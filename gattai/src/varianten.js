// ---- Game types and drawing of the board ----
// n: name, d: short line in the list, r: rule at the top of the help
const MD={
  classic:{n:$t("Klassisch"),d:$t("Schiebe Zahlen ins Ziel"),r:""},
  daily:{n:$t("Tagesrätsel"),d:$t("Jeden Tag ein neues Feld"),r:$t("Jeden Tag ein neues Rätsel in Größe Mittel, die Spielvariante wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie.")},
  sperr:{n:$t("Gesperrtes Zeichen"),d:$t("Ein Rechenzeichen fehlt"),r:$t("Eines der vier Rechenzeichen ist durchgestrichen und gesperrt. Du musst mit den drei anderen auskommen.")},
  vorrat:{n:$t("Zeichenvorrat"),d:$t("Jedes Zeichen reicht nur begrenzt"),r:$t("Auf jeder Zeichentaste steht, wie oft du sie noch benutzen darfst. Am Ende ist der Vorrat genau verbraucht. Trennst du eine Zahl wieder, bekommst du ihre Zeichen zurück.")},
  fest:{n:$t("Feste Zeichen"),d:$t("Das Zeichen steht schon dazwischen"),r:$t("Zwischen zwei Nachbarn steht das Zeichen schon fest. Du entscheidest nur, wohin du schiebst, gerechnet wird sofort. Blasse Zeichen gelten erst, wenn im Goldfeld eine Zahl liegt.")},
  mauern:{n:$t("Mauern"),d:$t("Hier kommt keine Zahl durch"),r:$t("Zwischen manchen Feldern steht eine Mauer. Über eine Mauer lässt sich keine Zahl schieben.")},
  rutschen:{n:$t("Rutschen"),d:$t("Zahlen gleiten über Lücken hinweg"),r:$t("Lücken halten hier niemanden auf: Eine Zahl gleitet in ihrer Zeile oder Spalte weiter, bis sie auf die nächste Zahl trifft. Darum zählt auch die Reihenfolge.")},
  hex:{n:$t("Sechsecke"),d:$t("Bis zu sechs Nachbarn"),r:$t("Das Feld besteht aus Sechsecken. Jede Zahl hat bis zu sechs Nachbarn.")},
  frei:{n:$t("Freie Ziele"),d:$t("Du bestimmst, wo jedes Ziel entsteht"),r:$t("Es gibt keine Goldfelder. Oben stehen die Zielzahlen, und du bestimmst, wo jede entsteht. Die Punkte darunter sagen, aus wie vielen Zahlen sie bestehen muss. Stimmt beides, wird die Zahl gold.")},
  gleich:{n:$t("Gleichstand"),d:$t("Am Ende sind alle Goldfelder gleich"),r:$t("Die Zielzahl steht nicht da. Alle Goldfelder müssen am Ende dieselbe Zahl zeigen, welche das ist, findest du heraus.")},
  ein:{n:$t("Ein Ziel"),d:$t("Alle Zahlen in ein einziges Feld"),r:$t("Alle Zahlen fließen in ein einziges Goldfeld. Jedes Rechenzeichen gibt es nur so oft, wie es auf der Taste steht, und am Ende ist der Vorrat genau verbraucht.")}};
// Order in the list and in the high scores: similar types together, from classic to exotic. [heading, types]
const GRP=[[$t("Original"),["classic","daily"]],[$t("Andere Zeichen"),["sperr","vorrat","fest"]],[$t("Anderes Feld"),["mauern","rutschen","hex"]],[$t("Andere Ziele"),["frei","gleich","ein"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
const SZ={klein:{n:$t("Klein")},mittel:{n:$t("Mittel##Größe")},gross:{n:$t("Groß")},mega:{n:$t("Mega")}},SZK=["klein","mittel","gross","mega"];
const dimOf=(m,d)=>m==="hex"?$t("{x} Felder",{x:d.reduce((a,b)=>a+b)}):d.join("×"),szTx=(m,z)=>dimOf(m,GT.sizeOf(m,z)),dimTx=p=>dimOf(p.mode,p.hx||p.sh);
// ---- Signs and small parts ----
const f2=v=>(+v).toFixed(2),SG={"+":"+","-":"−","*":"×","/":"÷"},SGN={"+":$t("plus"),"-":$t("minus"),"*":$t("mal"),"/":$t("geteilt")};
const tx=(x,y,t,s,c,w,e)=>'<text x="'+f2(x)+'" y="'+f2(y+s*.355)+'" font-size="'+f2(s)+'" font-weight="'+(w||600)+'" text-anchor="middle" font-family="Geist,sans-serif" fill="'+c+'" '+(e||"")+">"+t+"</text>";
// Drawn signs, the same everywhere
const sign=(x,y,o,r,c,w)=>'<g transform="translate('+f2(x)+" "+f2(y)+") scale("+f2(r)+')"><path d="'+{"+":"M-1 0H1M0-1V1","-":"M-1 0H1","*":"M-.75-.75L.75 .75M.75-.75L-.75 .75","/":"M-1 0H1"}[o]+'" stroke="'+c+'" stroke-width="'+f2((w||2)/r)+'" stroke-linecap="round" fill="none"/>'+(o==="/"?'<circle cy="-.72" r=".22" fill="'+c+'"/><circle cy=".72" r=".22" fill="'+c+'"/>':"")+"</g>";
const sgS=(o,w)=>'<svg width="'+(w||24)+'" height="'+(w||24)+'" viewBox="-12 -12 24 24" aria-hidden="true">'+sign(0,0,o,8,"currentColor",2.6)+"</svg>";
// k dots, the first f of them filled
function dots(x,y,k,f,r,c){const d=Math.min(r*3.1,r*22/k);let s="";for(let i=0;i<k;i++)s+='<circle cx="'+f2(x+(i-(k-1)/2)*d)+'" cy="'+f2(y)+'" r="'+f2(r)+'" fill="'+(i<f?c:"none")+'" stroke="'+c+'" stroke-width="1"/>';return s}
const hexp=(x,y,r)=>[...Array(6)].map((_,i)=>f2(x+r*Math.sin(i*Math.PI/3))+","+f2(y-r*Math.cos(i*Math.PI/3))).join(" ");
// How the number on every cell came about, as text: "(3 + 4) × 2"
function exprs(p,L){const s=p.a.slice(),ex=s.map(String),w=e=>/ [+−] /.test(e)?"("+e+")":e;
  for(const[f,t,o]of L){if(!o){ex[t]=ex[f];s[t]=s[f];s[f]=0;continue}const[a,b]=s[f]>s[t]||"+*".includes(o)?[f,t]:[t,f],m="*/".includes(o),B=ex[b];
    ex[t]=(m?w(ex[a]):ex[a])+" "+SG[o]+" "+(o==="+"?B:o==="/"&&B.includes(" ")?"("+B+")":w(B));s[t]=GT.calc(o,s[f],s[t]);s[f]=0}return ex}
// ---- The board ----
// Where the cells lie in a room of W x H: u = one cell, X, Y = centre. The targets of "Freie Ziele" stand in rows above the board
function geom(p,W,H,max){const Q=GT.xy(p),mx=Math.max(...Q.map(q=>q[0])),my=Math.max(...Q.map(q=>q[1])),n=p.T.length;let hd=0,rows=0,per=0,cw=0,ch=0;
  if(p.mode==="frei"){per=n<=6?n:n<=12?Math.ceil(n/2):Math.ceil(n/(n>14?3:2));rows=Math.ceil(n/per);cw=Math.min(66,W/per);ch=rows>2?31:rows>1?35:41;hd=rows*(ch+5)+6}
  if(p.mode==="gleich")hd=44;
  const u=Math.min((W-6)/(mx+1),(H-hd-12)/(my+1.08),max||92),y0=hd+6;
  return{W,H:y0+u*(my+1)+6,u,hd,rows,per,cw,ch,X:i=>(W-u*(mx+1))/2+u*(Q[i][0]+.5),Y:i=>y0+u*(Q[i][1]+.5)}}
// o: sel = chosen cell, push = [from, to] waiting for its sign, arr = cells the chosen number can go to, bad = cells marked red, hin = cell a hint has filled, nw = newest result, won
function boardSVG(p,L,W,H,o){o=o||{};const S=GT.state(p,L),G=geom(p,W,H,o.max),{u,X,Y}=G,hx=!!p.hx,g=u*(hx?.055:.075),h=u/2-g,rx=u*.2,tg=GT.tgAt(p),gold="var(--v-g)",slide=p.mode==="rutschen";let s="";
  const box=(x,y,f,k,w,d)=>hx?'<polygon points="'+hexp(x,y,h*1.13)+'" fill="'+f+'" stroke="'+k+'" stroke-width="'+w+'" stroke-linejoin="round" '+(d||"")+"/>":'<rect x="'+f2(x-h)+'" y="'+f2(y-h)+'" width="'+f2(2*h)+'" height="'+f2(2*h)+'" rx="'+f2(rx)+'" fill="'+f+'" stroke="'+k+'" stroke-width="'+w+'" '+(d||"")+"/>";
  const dn=S.s.map((v,i)=>GT.doneAt(p,S,i));
  if(p.mode==="frei")p.T.forEach((t,i)=>{const r=i/G.per|0,m=Math.min(G.per,p.T.length-r*G.per),x=W/2+(i%G.per-(m-1)/2)*G.cw,y=2+r*(G.ch+5),d=dn.includes(t),b=Math.min(G.cw-5,56),c=d?"var(--v-gt)":gold;
    s+='<rect x="'+f2(x-b/2)+'" y="'+f2(y)+'" width="'+f2(b)+'" height="'+G.ch+'" rx="10" fill="'+(d?gold:"var(--v-gf)")+'" stroke="'+gold+'" stroke-width="1.4"/>'+tx(x,y+G.ch*.36,t.v,G.rows>1?15:18,c,700)+dots(x,y+G.ch*.79,t.k,d?t.k:0,G.rows>1?1.9:2.2,c)});
  if(p.mode==="gleich")s+='<rect x="'+f2(W/2-98)+'" y="3" width="196" height="32" rx="16" fill="var(--v-gf)" stroke="'+gold+'" stroke-width="1.4"/>'+tx(W/2,19,$t("Alle Goldfelder gleich"),14.5,gold,600);
  // Trails of the numbers that have moved: the empty place, a line, the old number small
  const gone=S.to.map((t,i)=>t==null?-1:i).filter(i=>i>=0);
  for(const i of gone)s+=box(X(i),Y(i),"none","var(--v-e)",1.3,'stroke-dasharray="3 4"');
  for(const i of gone){const t=S.to[i],dx=X(t)-X(i),dy=Y(t)-Y(i),l=Math.hypot(dx,dy),a=u*.2,b=l-h-2;s+='<path d="M'+f2(X(i)+dx/l*a)+" "+f2(Y(i)+dy/l*a)+"L"+f2(X(i)+dx/l*b)+" "+f2(Y(i)+dy/l*b)+'" stroke="'+gold+'" stroke-width="2" stroke-linecap="round" opacity=".7"/>'}
  for(const i of gone)s+=tx(X(i),Y(i),p.a[i],u*.23,"var(--v-d)",500,slide?'stroke="var(--bg)" stroke-width="7" paint-order="stroke" stroke-linejoin="round"':"");
  const pu=o.push,D=pu?Math.hypot(X(pu[1])-X(pu[0]),Y(pu[1])-Y(pu[0])):1,sh=pu?1-u*.88/D:0,num=S.s.map((v,i)=>v?i:-1).filter(i=>i>=0);
  if(pu)s+=box(X(pu[0]),Y(pu[0]),"none","var(--v-e)",1.3,'stroke-dasharray="3 4"');
  // The number on its way lies on top
  if(pu)num.sort((a,b)=>(a===pu[0])-(b===pu[0]));
  for(const i of num){const v=S.s[i];let x=X(i),y=Y(i);const t=tg.get(i),d=dn[i],bad=o.bad&&o.bad.includes(i),full=t&&!d&&S.w[i]>=t.k&&(t.v||!o.open),on=o.sel===i||pu&&pu.includes(i),lift=o.sel===i||pu&&pu[0]===i,red=bad||full;
    if(pu&&pu[0]===i){x+=(X(pu[1])-x)*sh;y+=(Y(pu[1])-y)*sh}
    const c=red?"var(--v-r)":gold;
    let q;
    if(t){// Gold field: a slot with its target on a band at the top. Empty at first, one ring per number that belongs in it
      const e=v<0,bh=u*.3,yt=y-h*(hx?1.13:1),id="gf"+i,by=hx?y-h*.62:yt;
      q=box(x,y,d?"var(--v-gf)":"var(--bg)",c,d?3:red?2.4:on?3:1.8)
        +(hx?'<path d="M'+f2(x)+" "+f2(yt)+"L"+f2(x+h*.98)+" "+f2(y-h*.565)+"V"+f2(y-h*.2)+"H"+f2(x-h*.98)+"V"+f2(y-h*.565)+'Z" fill="'+c+'"/>'
          :'<path d="M'+f2(x-h)+" "+f2(yt+bh)+"V"+f2(yt+rx)+"q0 "+f2(-rx)+" "+f2(rx)+" "+f2(-rx)+"H"+f2(x+h-rx)+"q"+f2(rx)+" 0 "+f2(rx)+" "+f2(rx)+"V"+f2(yt+bh)+'Z" fill="'+c+'"/>');
      const cy=hx?y-h*.52:yt+bh/2,hs=hx?u*.25:u*.255;
      q+=d?'<path d="M'+f2(x-u*.095)+" "+f2(cy)+"l"+f2(u*.065)+" "+f2(u*.065)+"l"+f2(u*.125)+" "+f2(-u*.13)+'" fill="none" stroke="var(--v-gt)" stroke-width="'+f2(u*.045)+'" stroke-linecap="round" stroke-linejoin="round"/>':tx(x,cy,t.v||"=",hs,"var(--v-gt)",700);
      const my=hx?y+h*.32:y+bh*.42,dy=hx?y+h*.76:y+h-u*.1;
      q+=e?(t.k>8?tx(x,my,"0 / "+t.k,u*.2,c,600):dots(x,my,t.k,0,Math.min(u*.075,u*.23/t.k),c)):tx(x,my-u*.045,v,u*(String(v).length>2?.29:.34),d?gold:"var(--v-n)",700)+(t.k>8?tx(x,dy,S.w[i]+" / "+t.k,u*.14,c,700):dots(x,dy,t.k,S.w[i],u*.03,c))}
    else{q=(lift?box(x,y,"none",gold,f2(u*.13),'opacity=".28"'):"")+box(x,y,d?"var(--v-gf)":"var(--v-t)",red?"var(--v-r)":d||on?gold:"var(--v-l)",d?3:red?2.2:on?2:1.2)+tx(x,y,v,u*(String(v).length>2?.31:.38),d?gold:"var(--v-n)",700);
      if(S.w[i]>1){const e=red?"var(--v-r)":d?gold:"var(--v-d)";q+=S.w[i]>8?tx(x,y+h-u*.13,S.w[i],u*.15,e,700):dots(x,y+h-u*.13,S.w[i],S.w[i],u*.028,e)}}
    s+='<g data-c="'+i+'"><g class="'+(o.nw===i?"nw":"")+(o.hin===i?" hin":"")+'">'+q+"</g></g>"}
  if(p.walls)for(const[a,b]of p.walls){const x=(X(a)+X(b))/2,y=(Y(a)+Y(b))/2,v=Math.abs(Y(a)-Y(b))<1,l=u*.5;s+='<path d="M'+f2(x-(v?0:l))+" "+f2(y-(v?l:0))+"L"+f2(x+(v?0:l))+" "+f2(y+(v?l:0))+'" stroke="var(--v-w)" stroke-width="'+f2(u*.075)+'" stroke-linecap="round"/>'}
  if(p.sg)for(const k in p.sg){const[a,b]=k.split("_").map(Number);if(!S.s[a]||!S.s[b])continue;const x=(X(a)+X(b))/2,y=(Y(a)+Y(b))/2;const o=S.s[a]<0||S.s[b]<0?' opacity=".4"':"";s+='<g'+o+'><circle cx="'+f2(x)+'" cy="'+f2(y)+'" r="'+f2(u*.125)+'" fill="var(--bg)" stroke="var(--v-l)" stroke-width="1"/>'+sign(x,y,p.sg[k],u*.062,"var(--v-n)",Math.max(1.4,u*.026))+"</g>"}
  if(!pu)for(const b of o.arr||[]){const a=o.sel,l=Math.hypot(X(b)-X(a),Y(b)-Y(a)),q=u*.5/l,x=X(a)+(X(b)-X(a))*q,y=Y(a)+(Y(b)-Y(a))*q,an=Math.atan2(Y(b)-Y(a),X(b)-X(a))*180/Math.PI;s+='<g pointer-events="none" transform="translate('+f2(x)+" "+f2(y)+") rotate("+f2(an)+')"><circle r="'+f2(u*.12)+'" fill="'+gold+'"/><path d="M'+f2(-u*.025)+" "+f2(-u*.05)+"l"+f2(u*.05)+" "+f2(u*.05)+"l"+f2(-u*.05)+" "+f2(u*.05)+'" fill="none" stroke="var(--v-gt)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>'}
  if(pu){const e=(sh+1)/2,x=X(pu[0])+(X(pu[1])-X(pu[0]))*e,y=Y(pu[0])+(Y(pu[1])-Y(pu[0]))*e,r=u*.165;s+='<g pointer-events="none"><circle cx="'+f2(x)+'" cy="'+f2(y)+'" r="'+f2(r)+'" fill="'+gold+'" stroke="var(--bg)" stroke-width="2.5"/>'+(pu[2]?sign(x,y,pu[2],r*.42,"var(--v-gt)",2.4):tx(x,y,"?",r*1.25,"var(--v-gt)",700))+"</g>"}
  return'<svg xmlns="http://www.w3.org/2000/svg" width="'+f2(W)+'" height="'+f2(G.H)+'" viewBox="0 0 '+f2(W)+" "+f2(G.H)+'">'+s+"</svg>"}
// ---- Pictures of the game types ----
// no: without the sign that is just being chosen (start screen)
function pic(k,no){let s="";const G="var(--v-g)",r1=v=>f2(v),
  bx=(x,y,t,g,z=19)=>{s+='<rect x="'+r1(x-z/2)+'" y="'+r1(y-z/2)+'" width="'+z+'" height="'+z+'" rx="5" fill="'+(g?"var(--v-gf)":"var(--v-t)")+'" stroke="'+(g?G:"var(--v-l)")+'" stroke-width="1.4"/>'+tx(x,y,t,z<15?9:t.length>1?10:11.5,g?G:"var(--v-n)",700)},
  gl=(x,y,g,t,z=21)=>{const h=z/2,b=z*.36;s+='<rect x="'+r1(x-h)+'" y="'+r1(y-h)+'" width="'+z+'" height="'+z+'" rx="5" fill="var(--bg)" stroke="'+G+'" stroke-width="1.4"/><path d="M'+r1(x-h)+" "+r1(y-h+b)+"v"+r1(5-b)+"q0-5 5-5h"+r1(z-10)+"q5 0 5 5v"+r1(b-5)+'z" fill="'+G+'"/>'+tx(x,y-h+b/2+.2,g,b*.86,"var(--v-gt)",700)+(t?tx(x,y+b/2,t,z*.44,"var(--v-n)",700):dots(x,y+b/2,3,0,1.7,G))},
  gh=(x,y)=>{s+='<rect x="'+(x-9.5)+'" y="'+(y-9.5)+'" width="19" height="19" rx="5" fill="none" stroke="var(--v-l)" stroke-width="1.2" stroke-dasharray="2.5 3"/>'},p=[13,35,57],q4=(i,d=30)=>[20+i%2*d,20+(i>>1)*d];
  if(k==="hex")[[24,16,"3"],[46,16,"5"],[13,35,"8"],[57,35,"2"],[24,54,"7"],[46,54,"4"],[35,35,"24"]].forEach(([x,y,t],i)=>{const g=i===6;s+='<polygon points="'+hexp(x,y,11.6)+'" fill="'+(g?"var(--v-gf)":"var(--v-t)")+'" stroke="'+(g?G:"var(--v-l)")+'" stroke-width="1.4" stroke-linejoin="round"/>'+tx(x,y,t,11,g?G:"var(--v-n)",700)});
  else if(k==="fest"){["4","6","2"].forEach((t,i)=>bx(...q4(i),t,0,23));gl(50,50,"24","",23);[["+",35,20],["*",20,35],["-",50,35],["*",35,50]].forEach(([o,x,y])=>{s+='<circle cx="'+x+'" cy="'+y+'" r="5.5" fill="var(--bg)" stroke="var(--v-l)" stroke-width="1"/>'+sign(x,y,o,2.6,"var(--v-n)",1.6)})}
  else if(k==="vorrat"||k==="sperr")GT.OPS.forEach((o,i)=>{const[x,y]=q4(i),v=k==="vorrat",n=!v&&!i;s+='<rect x="'+(x-12.5)+'" y="'+(y-12.5)+'" width="25" height="25" rx="7" fill="var(--v-t)" stroke="'+(n?"var(--v-r)":"var(--v-l)")+'" stroke-width="1.4"/><g opacity="'+(n?.45:1)+'">'+sign(v?x-3:x,v?y+2:y,o,5,"var(--v-n)",2.2)+"</g>"+(v?tx(x+7.5,y-6,[3,1,2,1][i],9,G,700):n?'<path d="M'+(x-9)+" "+(y+9)+"L"+(x+9)+" "+(y-9)+'" stroke="var(--v-r)" stroke-width="2.2" stroke-linecap="round"/>':"")});
  else if(k==="gleich"){[0,1,2,3].forEach(i=>gl(18+i%2*34,18+(i>>1)*34,"=","24",24));s+=tx(35,18,"=",13,G,700)+tx(35,52,"=",13,G,700)}
  else if(k==="ein"){p.forEach((y,j)=>p.forEach((x,i)=>{if(i!==1||j!==1)bx(x,y,["725","3.8","649"][j][i])}));gl(35,35,"96","",21)}
  else if(k==="frei"){bx(20,14,"36",1,21);bx(50,14,"15",1,21);["9","4","3","5","2","8","7","6"].forEach((t,i)=>bx(12.5+i%4*15,39+(i>>2)*15.5,t,0,13.5))}
  else if(k==="rutschen"){bx(13,20,"6");gh(35,20);gl(57,20,"24","4",20);s+='<path d="M25 20H43M39 16l4 4-4 4" fill="none" stroke="'+G+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';bx(13,50,"3");bx(35,50,"8");gh(57,50)}
  else if(k==="mauern"){["5","3","8"].forEach((t,i)=>bx(...q4(i),t,0,23));gl(50,50,"24","",23);s+='<path d="M35 7V33M7 35H35" stroke="var(--v-w)" stroke-width="3.5" stroke-linecap="round" fill="none"/>'}
  else{[["2",13,13],["8",35,13],["7",13,57],["5",57,13],["3",57,57]].forEach(([t,x,y])=>bx(x,y,t));gh(13,35);gh(35,57);bx(29,35,"9",0,20);gl(57,35,"36","4",22);if(!no)s+='<circle cx="43" cy="35" r="6" fill="'+G+'" stroke="var(--bg)" stroke-width="1.5"/>'+sign(43,35,"*",2.8,"var(--v-gt)",1.7)}
  return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 70 70">'+s+"</svg>"}
// Calendar sheet with today's date on the picture of the daily puzzle: the same block in every game, same size and corner.
// s: the finished picture, k: the part of its width that counts as the picture (Wordle has a wider margin)
const calTag=(s,k=1)=>{const[x,y,w,h]=/viewBox="([^"]+)"/.exec(s)[1].split(" ").map(Number),S=Math.max(w,h)*k,f=v=>v.toFixed(3);
  return s.replace(/<\/svg>$/,'<g transform="translate('+f(x+w/2+S*.09)+" "+f(y+h/2-S*.49)+") scale("+f(S*.4/22)+')"><rect width="22" height="22" rx="4" style="fill:#f4f1ea;stroke:#1b1c1e;stroke-width:1"/><path d="M.5 7V4A3.5 3.5 0 0 1 4 .5h14A3.5 3.5 0 0 1 21.5 4v3z" style="fill:#c9b17a;stroke:none"/><text x="11" y="18.5" style="font:700 11px Geist,sans-serif;text-anchor:middle;dominant-baseline:auto;letter-spacing:0;fill:#1b1c1e;stroke:none">'+new Date().getDate()+"</text></g></svg>")};
function mini(m){const h=pic(m);return m==="daily"?calTag(h):h}
// Example on the start screen: the sign fades in
const demoSVG=m=>m!=="classic"&&m!=="daily"?pic(m):pic("classic",true).replace("<svg ",'<svg class="dl" ')+pic("classic").replace("<svg ",'<svg class="dl on" ');
// ---- Tagesrätsel: one puzzle per day (the same for everyone), the game type changes every day ----
// The order is fixed and separate from GRP, so new types don't change earlier days
const DTYPES=["classic","hex","vorrat","mauern","gleich","sperr","rutschen","fest","ein","frei"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dType=k=>DTYPES[Math.round(new Date(k+"T12:00:00").getTime()/864e5)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString(TXT.loc,{day:"numeric",month:"long"});
function makeDaily(k){let h=1779033703;for(const ch of"gt-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;
  const p=GT.generate(dType(k),"mittel","mittel",h>>>0);if(p)p.day=k;return p}
