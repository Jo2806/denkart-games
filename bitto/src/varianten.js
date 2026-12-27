// ---- Game types and drawing of the board ----
// n: name, d: short line in the list, r: rule at the top of the help
const MD={
  classic:{n:$t("Klassisch"),d:$t("Mit wenigen Befehlen ans Ziel"),r:""},
  daily:{n:$t("Tagesrätsel"),d:$t("Jeden Tag ein neues Muster"),r:$t("Jeden Tag ein neues Rätsel in Größe Mittel, die Spielvariante wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie.")},
  sperr:{n:$t("Gesperrter Befehl"),d:$t("Ein Befehl fehlt, finde einen Umweg"),r:$t("Einer der Befehle ist durchgestrichen und gesperrt. Mit ihm ginge es schneller, du musst also einen Umweg finden.")},
  kasten:{n:$t("Baukasten"),d:$t("Alle Befehle liegen bereit, du ordnest sie"),r:$t("Die Befehle liegen fertig bereit. Du brauchst jeden genau einmal, und nur eine Reihenfolge führt zum Ziel.")},
  luecke:{n:$t("Lücken"),d:$t("Ein Teil der Befehle steht schon da"),r:$t("Einige Befehle stehen schon da, die anderen fehlen. Tippe eine Lücke an und wähle den Befehl. Sobald eine Zeile feststeht, siehst du ihr Muster.")},
  doppelt:{n:$t("Doppelt"),d:$t("Dieselben Befehle für zwei Muster"),r:$t("Jeder Befehl verändert beide Muster zugleich. Am Ende müssen beide ihr Ziel erreichen.")},
  zwischen:{n:$t("Zwischenziel"),d:$t("Unterwegs ein zweites Muster treffen"),r:$t("Das blaue Muster ganz oben muss unterwegs vorkommen, also in irgendeiner Zeile zwischen Start und Ziel.")},
  maske:{n:$t("Maske"),d:$t("UND, ODER, XOR mit festem Muster"),r:$t("Das blaue Muster ist die Maske. UND lässt ein Feld nur voll, wenn es auch in der Maske voll ist. ODER füllt alle Felder der Maske dazu. XOR kehrt genau die Felder um, die in der Maske voll sind. Hier geht es nur vom Start aus.")},
  zahl:{n:$t("Als Zahl"),d:$t("Das Ziel steht nur als Zahl da"),r:$t("Das Ziel ist eine Zahl. Jedes Feld hat den Wert, der über ihm steht. Zähle die Werte der vollen Felder zusammen, das ergibt die Zahl eines Musters. Hier geht es nur vom Start aus.")},
  quad:{n:$t("Im Quadrat"),d:$t("Zeilen und Spalten schieben, drehen"),r:$t("Das Muster ist ein Quadrat. Du schiebst alles zur Seite, nach oben oder nach unten, drehst es um ein Viertel nach rechts oder kehrst die erste Zeile um.")}};
// Order in the list and in the high scores: similar types together, from classic to exotic. [heading, types]
const GRP=[[$t("Original"),["classic","daily"]],[$t("Andere Vorgaben"),["sperr","kasten","luecke"]],[$t("Mehrere Muster"),["doppelt","zwischen"]],[$t("Rechnen"),["maske","zahl"]],[$t("Ganz anders"),["quad"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
const SZ={klein:{n:$t("Klein")},mittel:{n:$t("Mittel##Größe")},gross:{n:$t("Groß")},mega:{n:$t("Mega")}},SZK=["klein","mittel","gross","mega"];
const dimOf=(m,n)=>m==="quad"?n+"×"+n:$t("{x} Bit",{x:((m==="doppelt"?"2×":"")+n)}),szTx=(m,z)=>dimOf(m,BM.sizeOf(m,z)),dimTx=p=>dimOf(p.mode,p.n);
// ---- Commands: icon centred on 0, about 24 wide, and name ----
const f2=v=>(+v).toFixed(2),lnP=(d,w,x)=>'<path d="'+d+'" fill="none" stroke="currentColor" stroke-width="'+(w||2.6)+'" stroke-linecap="round" stroke-linejoin="round" '+(x||"")+"/>";
const tx=(t,s,x,y,e)=>'<text x="'+f2(x||0)+'" y="'+f2((y||0)+s*.35)+'" font-size="'+s+'" font-weight="700" text-anchor="middle" font-family="Geist,sans-serif" fill="currentColor"'+(e||"")+">"+t+"</text>";
const INV='<circle r="8.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M0-8.5A8.5 8.5 0 0 1 0 8.5Z" fill="currentColor"/>';
const sq=(x,y,on,o)=>'<rect x="'+x+'" y="'+y+'" width="6" height="6" rx="1.5" fill="'+(on?"currentColor":"none")+'" stroke="currentColor" stroke-width="1.4"'+(o?' opacity="'+o+'"':"")+"/>";
const IK={l:lnP("M9 0H-9M-3-6l-6 6 6 6"),r:lnP("M-9 0H9M3-6l6 6-6 6"),u:lnP("M0 9V-9M-6-3l6-6 6 6"),d:lnP("M0-9V9M-6 3l6 6 6-6"),
  M:lnP("M0-10V10",1.8,'stroke-dasharray="2.5 4"')+lnP("M-4.5-7V7H-12Z",2.1)+'<path d="M4.5-7V7H12Z" fill="currentColor" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/>',I:INV,
  H:'<rect x="-13" y="-7" width="26" height="14" rx="4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-dasharray="3 3" opacity=".6"/><g transform="translate(6.5 0) scale(.62)">'+INV+"</g>",
  P:tx("+1",17),A:tx($t("UND"),12),O:tx($t("ODER"),10),X:tx("XOR",12),T:lnP("M7.5-4.5A8.5 8.5 0 1 0 8.5 2M8.5-10V-4H2.5",2.4),
  Z:[0,1,2].map(i=>sq(-10+i*7,-10,i!==1)).join("")+[0,1,2,3,4,5].map(i=>sq(-10+i%3*7,-3+(i/3|0)*7,0,.45)).join("")};
const KN={l:$t("links"),r:$t("rechts"),u:$t("hoch"),d:$t("runter"),M:$t("spiegeln"),I:$t("umkehren"),H:$t("Hälfte"),P:$t("plus eins"),A:$t("beide"),O:$t("einer"),X:$t("nur einer"),T:$t("drehen"),Z:$t("1. Zeile")};
const LN={H:$t("rechte Hälfte umkehren"),A:$t("und"),O:$t("oder"),X:$t("entweder oder"),Z:$t("erste Zeile umkehren")};
// Direction of a shift as a key: l r u d
const dirOf=c=>BM.isS(c)?(c[0]==="S"?BM.amt(c)>0?"l":"r":BM.amt(c)>0?"u":"d"):c[0],cmdN=c=>BM.isS(c)?KN[dirOf(c)]+" "+Math.abs(BM.amt(c)):LN[c]||KN[c];
// tall: number below the arrow (chips between the squares)
const cmdG=(c,tall)=>BM.isS(c)?'<g transform="translate('+(tall?"0 -8":"-9 0")+') scale(.8)">'+IK[dirOf(c)]+"</g>"+tx(Math.abs(BM.amt(c)),15,tall?0:11,tall?12:0):'<g transform="scale('+(tall?.84:.92)+')">'+IK[c]+"</g>";
const icS=(k,w)=>'<svg width="'+(w||28)+'" height="'+(w?w*.857:24)+'" viewBox="-14 -12 28 24" aria-hidden="true">'+IK[k]+"</svg>";
const cmdS=c=>'<svg width="46" height="24" viewBox="-23 -12 46 24" aria-hidden="true">'+cmdG(c)+"</svg>";
// ---- The board ----
// Chip with a command. st: "" from the start, back = from the target, free, cur = next, gap, fix; bad, hin = marks
function chip(x,y,w,h,c,q,a){
  const st=q.st,e=!c,g=st==="back"||st==="cur"||st==="gap",on=q.bad?"var(--m-e)":g||q.hin?"var(--m-g)":e?"var(--m-c)":st==="fix"?"var(--m-0)":"var(--m-kl)";
  return'<g class="'+(q.hin?"hin":"")+(q.nw?" nw":"")+'"'+(a||"")+'><g transform="translate('+f2(x)+" "+f2(y)+')" color="'+(q.bad?"var(--m-e)":st==="back"||e&&g?"var(--m-g)":"var(--tx)")+'"><rect x="'+f2(-w/2)+'" y="'+f2(-h/2)+'" width="'+f2(w)+'" height="'+f2(h)+'" rx="10" fill="'+(e?(st==="cur"?"var(--m-gf)":"transparent"):st==="fix"?"none":"var(--m-k)")+'" stroke="'+on+'" stroke-width="'+(st==="cur"||q.bad||q.hin?2:1.4)+'"'+(e&&st!=="cur"?' stroke-dasharray="4 4"':"")+"/>"
    +(c?"<g"+(h<28&&w>40?' transform="scale('+f2(h/29)+')"':"")+">"+cmdG(c,h>w)+"</g>":st==="gap"||q.sel?tx("?",16):"")+"</g></g>"}
// Row of cells. v: 0 and 1, or null while unknown
// Every known cell carries its bit (Jo, 2026-12-26): a dark 1 on a full cell, a light 0 on an empty one. x, y: middle, w, h: size of the cell
const digit=(x,y,on,w,h)=>{const z=Math.min(h*.62,w*.8,20);return'<text x="'+f2(x)+'" y="'+f2(y+z*.36)+'" font-size="'+f2(z)+'" font-weight="700" text-anchor="middle" font-family="Geist,sans-serif" fill="'+(on?"var(--bg)":"var(--tx)")+'"'+(on?"":' opacity=".85"')+">"+(on?1:0)+"</text>"};
function cells(x,y,cw,ch,gap,v,n,col){let s="";const p=Math.max(1.1,cw*.07);for(let i=0;i<n;i++){const X=x+i*cw+(i>=n/2?gap:0),on=v&&v[i];
  s+='<rect x="'+f2(X+p)+'" y="'+f2(y-ch/2)+'" width="'+f2(cw-2*p)+'" height="'+f2(ch)+'" rx="'+f2(Math.min(cw*.2,8))+'" fill="'+(on?col:"none")+'" stroke="'+(on?col:v?"var(--m-0)":"var(--m-c)")+'" stroke-width="'+(cw<18?1.1:1.4)+'"'+(v?"":' stroke-dasharray="3 4"')+"/>"+(v?digit(X+cw/2,y,on,cw-2*p,ch):"")}return s}
// The last command is used and the pattern does not fit: one cell shows both, own pattern above (a), wanted one below (b), so the board keeps its rows. b null = only the upper half
function duo(x,y,w,h,a,b){const g=Math.max(1.2,h*.05),k=(h-g)/2,q=(Y,on,c)=>'<rect x="'+f2(x)+'" y="'+f2(Y)+'" width="'+f2(w)+'" height="'+f2(k)+'" rx="'+f2(Math.min(w,k)*.2)+'" fill="'+(on?c:"none")+'" stroke="'+(on?c:"var(--m-0)")+'" stroke-width="1.1"/>'+digit(x+w/2,Y+k/2,on,w,k*1.25);
  return q(y,a,"var(--m-1)")+(b==null?"":q(y+k+g,b,"var(--m-g)")+(a!==b?'<rect x="'+f2(x-1)+'" y="'+f2(y-1)+'" width="'+f2(w+2)+'" height="'+f2(h+2)+'" rx="'+f2(Math.min(w*.2,8)+1)+'" fill="none" stroke="var(--m-e)" stroke-width="1.8"/>':""))}
const sTx=(x,y,t,c,s)=>'<text x="'+f2(x)+'" y="'+f2(y)+'" font-size="'+(s||14)+'" font-weight="600" text-anchor="middle" font-family="Geist,sans-serif" fill="'+c+'">'+t+"</text>";
const frame=(x,y,w,h,c,d)=>'<rect x="'+f2(x)+'" y="'+f2(y)+'" width="'+f2(w)+'" height="'+f2(h)+'" rx="12" fill="none" stroke="'+c+'" stroke-width="1.8"'+(d?' stroke-dasharray="5 4"':"")+"/>";
// What there is to see: rows [{v: pattern or null, t: f start side, b target side, e unknown, side, meet}], chips between them [{c, st, i, side}], cur: active row. x: own pattern and wanted one [a, b] in the row where they do not fit
function view(p,R,o){o=o||{};const{F,B}=BM.sides(p,R),won=!!o.won,Q=[],C=[];
  if(R.c){const N=R.c.length,all=R.c.every(Boolean);for(let i=0;i<=N;i++){const f=i<F.length,b=i>=N+1-B.length;Q.push(i===N?{v:p.g,t:"b"}:f?{v:F[i],t:"f"}:b?{v:B[i-(N+1-B.length)],t:"b"}:{v:null,t:"e"})}
    R.c.forEach((c,i)=>C.push({c,i,sel:!won&&i===R.sel,st:p.pre[i]?"fix":!won&&i===R.sel&&!c?"cur":c?"":"gap",gap:!p.pre[i]}));if(all&&!won)Q[N].x=[F[N],p.g];return{Q,C,cur:null}}
  const B0={},nf=R.f.length,nb=R.b.length,fr=Math.max(0,p.lim-nf-nb),side=R.side||"f",cm=q=>BM.cmdOf(p,q);
  F.forEach(v=>Q.push({v,t:"f",side:"f"}));R.f.forEach((c,i)=>C.push({c:cm(c),st:"",side:"f",i}));
  if(won){// both sides have met: the pattern stands there once
    if(nb)B.shift();else Q.pop();if(!nb)Q.push({v:p.g,t:"b"})}
  else{for(let i=0;i<fr-1;i++)Q.push({v:null,t:"e"});for(let i=0;i<fr;i++)C.push({st:i===(side==="b"?fr-1:0)?"cur":"free"});
    // No command left, and the two sides differ: they share one row, so nothing moves
    if(!fr){const x=[F[nf],B[0]];if(nb)B.shift();else Q.pop();(nb?Q[nf]:B0).x=x}}
  if(!won||nb)B.forEach((v,i)=>Q.push(i||!B0.x?{v,t:"b",side:"b"}:{...B0,v,t:"b",side:"b"}));R.b.forEach((c,i)=>C.push({c:cm(c),st:"back",side:"b",i}));
  return{Q,C,cur:won?null:side==="b"?Q.length-1-nb:nf}}
// W, H: room; o: won, bad {f,b} or {c}, hin [side, number], nw = the newest command comes in softly
function boardSVG(p,R,W,H,o){o=o||{};const{Q,C,cur}=view(p,R,o),n=p.n,N=Q.length,mark=q=>{const x=o.bad,s=q.side;q.bad=x&&(x.c?x.c.includes(q.i):s==="f"&&q.c&&q.i>=x.f||s==="b"&&q.i<R.b.length-x.b);q.hin=o.hin&&o.hin[1]===q.i&&(R.c?true:o.hin[0]===s&&!!q.c);q.nw=o.nw&&o.nw[1]===q.i&&o.nw[0]===s;return q};
  C.forEach(mark);let s="";const att=q=>q.gap?' data-g="'+q.i+'"':q.side?' data-sd="'+q.side+'"':"";
  if(p.mode==="quad"){const per=3,L=Math.ceil(N/per),gx=46,S=Math.min((W-gx*(per-1)-14)/per,(H-22)/L-46,118),u=S/n,x0=(W-S*per-gx*(per-1))/2,pt=Math.min((H-14)/L,S+62),hh=8+L*pt-(pt-S)+28;
    Q.forEach((r,i)=>{const X=x0+i%per*(S+gx),Y=8+(i/per|0)*pt,v=r.v&&BM.bits(p,r.v),col=r.t==="b"?"var(--m-g)":"var(--m-1)",g=u*.08,[xa,xb]=r.x?r.x.map(q=>BM.bits(p,q)):[];let h="";
      for(let k=0;k<n*n;k++){const on=v&&v[k];if(xa){h+=duo(X+k%n*u+g,Y+(k/n|0)*u+g,u-2*g,u-2*g,xa[k],xb[k]);continue}h+='<rect x="'+f2(X+k%n*u+g)+'" y="'+f2(Y+(k/n|0)*u+g)+'" width="'+f2(u-2*g)+'" height="'+f2(u-2*g)+'" rx="'+f2(u*.2)+'" fill="'+(on?col:"none")+'" stroke="'+(on?col:v?"var(--m-0)":"var(--m-c)")+'" stroke-width="1.2"'+(v?"":' stroke-dasharray="3 3"')+"/>"+(v?digit(X+k%n*u+u/2,Y+(k/n|0)*u+u/2,on,u-2*g,u-2*g):"")}
      if(cur===i||r.x)h+=frame(X-5,Y-5,S+10,S+10,r.x?"var(--m-e)":"var(--m-g)");if(!i||i===N-1)h+=sTx(X+S/2,Y+S+20,(ne(r)?"≠ ":"")+(i?$t("Ziel##Muster"):$t("Start")),r.x?"var(--m-e)":i?"var(--m-g)":"var(--gs-dim)");
      s+="<g"+(r.side?' data-sd="'+r.side+'"':"")+'><rect x="'+f2(X-8)+'" y="'+f2(Y-8)+'" width="'+f2(S+16)+'" height="'+f2(S+30)+'" fill="transparent"/>'+h+"</g>";
      if(i<N-1){const q=C[i],m=i%per<per-1;s+=m?chip(X+S+gx/2,Y+S/2,33,48,q.c,q,att(q)):chip(X+S/2,Y+S+(pt-S)/2,54,30,q.c,q,att(q))}});
    return svgOf(W,hh,s)}
  const two=p.k===2,vals=p.mode==="zahl",hd=p.mask!=null?p.mask:p.mid,hv=hd!=null,side=two&&n>8?58:68,cwC=side-12,gap=two?0:Math.max(4,W*.016),tg=two?(n>8?12:18):0,cols=two?2*n:n,cw=Math.min((W-side-gap-tg-10)/cols,56),bw=cw*cols+gap+tg,x0=(W-bw-side)/2+4,top=(vals?22:3)+(hv?60:0),
    pt=Math.min((H-top-6)/N,66),ch=Math.max(12,Math.min(cw*1.5,pt-13,46)),Y=i=>top+pt*(i+.5),cx=x0+bw+side/2+4,hh=top+pt*N+5,cen=two?0:gap;
  if(vals)for(let i=0;i<n;i++)s+=sTx(x0+i*cw+(i>=n/2?gap:0)+cw/2,top-7,2**(n-1-i),"var(--gs-dim)",Math.min(13,cw*.36).toFixed(1));
  const ms=Q.some(r=>r.x&&!ne(r));// both sides fit, but the pattern on the way is missing
  if(hv)s+=cells(x0,25,cw,Math.min(ch,34),gap,BM.bits(p,hd),n,"var(--m-b)")+sTx(cx,30,p.mask!=null?$t("Maske"):ms?"fehlt":$t("Zwischen"),ms?"var(--m-e)":"var(--m-b)",p.mask!=null?14:12.5)+'<path d="M'+f2(x0)+" 54H"+f2(cx+cwC/2)+'" stroke="var(--m-c)" stroke-width="1.2"/>';
  Q.forEach((r,i)=>{const y=Y(i),col=r.t==="b"?"var(--m-g)":"var(--m-1)",last=i===N-1;let h="";
    if(r.x){const H=Math.min(ch+8,pt-8),p1=Math.max(1.1,cw*.07),nr=vals&&last,A=BM.parts(p,r.x[0]),Z=BM.parts(p,r.x[1]);
      for(let t=0;t<(two?2:1);t++){const a=BM.bits(p,A[t]),b=BM.bits(p,Z[t]);for(let k=0;k<n;k++)h+=duo(x0+t*(n*cw+tg)+k*cw+(k>=n/2?cen:0)+p1,y-H/2,cw-2*p1,H,a[k],nr?null:b[k])}
      if(nr)h+='<rect x="'+f2(x0+1)+'" y="'+f2(y+1)+'" width="'+f2(bw-2)+'" height="'+f2(H/2)+'" rx="7" fill="var(--m-gf)" stroke="var(--m-e)" stroke-width="1.6"/>'+sTx(x0+bw/2,y+1+H/4+Math.min(6,H*.14),r.x[0]+" ≠ "+p.g,"var(--m-g)",Math.min(17,H*.38))
      h+=frame(x0-4.5,y-H/2-4.5,bw+9,H+9,"var(--m-e)")}
    else if(vals&&last&&!o.won)h+='<rect x="'+f2(x0+1)+'" y="'+f2(y-ch/2)+'" width="'+f2(bw-2)+'" height="'+f2(ch)+'" rx="11" fill="var(--m-gf)" stroke="var(--m-g)" stroke-width="1.6"/>'+sTx(x0+bw/2,y+Math.min(9,ch*.3),p.g,"var(--m-g)",Math.min(26,ch*.8));
    else if(r.v==null){h+=cells(x0,y,cw,ch,cen,null,n,col);if(two)h+=cells(x0+n*cw+tg,y,cw,ch,0,null,n,col)}
    else{const[a,b]=BM.parts(p,r.v);h+=cells(x0,y,cw,ch,cen,BM.bits(p,a),n,col);if(two)h+=cells(x0+n*cw+tg,y,cw,ch,0,BM.bits(p,b),n,col)}
    const F=(c,d)=>frame(x0-4.5,y-ch/2-4.5,bw+9,ch+9,c,d);if(r.x);else{if(r.v!=null&&r.v===p.mid)h+=F("var(--m-b)",cur===i);if(cur===i&&!(r.v===p.mid&&p.mid!=null))h+=F("var(--m-g)");else if(cur===i)h+=frame(x0-7.5,y-ch/2-7.5,bw+15,ch+15,"var(--m-g)")}
    if(!i||last)h+=sTx(cx,y+(i?Math.min(13,pt*.24):-Math.min(3,pt*.06)),(ne(r)?"≠ ":"")+(i?$t("Ziel##Muster"):$t("Start")),r.x?"var(--m-e)":i?"var(--m-g)":"var(--gs-dim)");else if(ne(r))h+=sTx(cx,y+5,"≠","var(--m-e)",15);
    s+="<g"+(r.side?' data-sd="'+r.side+'"':"")+'><rect x="'+f2(x0-6)+'" y="'+f2(y-pt/2)+'" width="'+f2(bw+side+4)+'" height="'+f2(pt)+'" fill="transparent"/>'+h+"</g>"});
  C.forEach((q,i)=>{s+=chip(cx,Y(i)+pt/2+(i===0?2:i===N-2?-3:0),cwC,Math.min(32,pt*.62),q.c,q,att(q))});
  return svgOf(W,hh,s)}
const ne=r=>r.x&&r.x[0]!==r.x[1];
const svgOf=(w,h,s)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+f2(w)+'" height="'+f2(h)+'" viewBox="0 0 '+f2(w)+" "+f2(h)+'">'+s+"</svg>";
// ---- Pictures of the game types ----
function pic(k,no){const n=4,I="var(--m-1)",G="var(--m-g)",a=[0,1,1,0],b=[1,1,0,0],c=[1,1,0,1];let s="";
  const Rw=(v,y,cl,X=5,U=15,h=14)=>{for(let i=0;i<n;i++){const on=v&&v[i];s+='<rect x="'+f2(X+i*U+1.2)+'" y="'+(y-h/2)+'" width="'+f2(U-2.4)+'" height="'+h+'" rx="'+(U<10?2.4:3.5)+'" fill="'+(on?cl:"none")+'" stroke="'+(on?cl:"var(--m-0)")+'" stroke-width="1.2"'+(v?"":' stroke-dasharray="2.5 2.5"')+"/>"+(v?digit(X+i*U+U/2,y,on,U-2.4,h):"")}};
  if(k==="kasten")[["l",20,20],["P",50,20],["H",20,50],["I",50,50]].forEach(([q,x,y],i)=>{s+='<rect x="'+(x-13)+'" y="'+(y-13)+'" width="26" height="26" rx="7" fill="none" stroke="'+(i?"var(--m-0)":G)+'" stroke-width="1.5"/><g color="'+(i?"var(--tx)":G)+'" transform="translate('+x+" "+y+') scale(.72)">'+IK[q]+"</g>"});
  else if(k==="quad")[0,1,1,0,0,0,1,0,1,0,1,0,0,0,0,1].forEach((v,i)=>{const q=i>3?I:G;s+='<rect x="'+(6.2+i%4*15)+'" y="'+(6.2+(i/4|0)*15)+'" width="12.6" height="12.6" rx="3.2" fill="'+(v?q:"none")+'" stroke="'+(v?q:"var(--m-0)")+'" stroke-width="1.2"/>'+digit(12.5+i%4*15,12.5+(i/4|0)*15,v,12.6,12.6)});
  else if(k==="doppelt")[[a,[1,0,0,1]],[b,[0,0,1,1]],[c,[0,1,0,0]]].forEach((q,i)=>{Rw(q[0],14+21*i,i>1?G:I,2,7.8,12);Rw(q[1],14+21*i,i>1?G:I,37,7.8,12)});
  else if(k==="maske"){Rw(a,14,I);Rw(b,35,"var(--m-b)");Rw([0,1,0,0],56,G)}
  else{Rw(a,14,I);Rw(k==="luecke"||no?null:b,35,I);if(k==="zahl")s+='<rect x="6" y="46" width="58" height="20" rx="6" fill="var(--m-gf)" stroke="var(--m-g)" stroke-width="1.3"/><g color="var(--m-g)">'+tx("13",14,35,56)+"</g>";else Rw(c,56,G);
    if(k==="zwischen")s+='<rect x="2.5" y="24.5" width="65" height="21" rx="6" fill="none" stroke="var(--m-b)" stroke-width="1.5" stroke-dasharray="4 3"/>';
    if(k==="sperr")s+='<circle cx="57" cy="13" r="10.5" fill="var(--bg)" stroke="var(--m-e)" stroke-width="2"/><path d="M50 6L64 20" stroke="var(--m-e)" stroke-width="2"/>'}
  return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 70 70">'+s+"</svg>"}
// Calendar sheet with today's date on the picture of the daily puzzle: the same block in every game, same size and corner.
// s: the finished picture, k: the part of its width that counts as the picture (Wordle has a wider margin)
const calTag=(s,k=1)=>{const[x,y,w,h]=/viewBox="([^"]+)"/.exec(s)[1].split(" ").map(Number),S=Math.max(w,h)*k,f=v=>v.toFixed(3);
  return s.replace(/<\/svg>$/,'<g transform="translate('+f(x+w/2+S*.09)+" "+f(y+h/2-S*.49)+") scale("+f(S*.4/22)+')"><rect width="22" height="22" rx="4" style="fill:#f4f1ea;stroke:#1b1c1e;stroke-width:1"/><path d="M.5 7V4A3.5 3.5 0 0 1 4 .5h14A3.5 3.5 0 0 1 21.5 4v3z" style="fill:#c9b17a;stroke:none"/><text x="11" y="18.5" style="font:700 11px Geist,sans-serif;text-anchor:middle;dominant-baseline:auto;letter-spacing:0;fill:#1b1c1e;stroke:none">'+new Date().getDate()+"</text></g></svg>")};
function mini(m){const h=pic(m);return m==="daily"?calTag(h):h}
// Example on the start screen: the row in the middle fades in
const demoSVG=m=>["kasten","quad","doppelt","maske","luecke"].includes(m)?pic(m):pic(m,true).replace("<svg ",'<svg class="dl" ')+pic(m).replace("<svg ",'<svg class="dl on" ');
// ---- Tagesrätsel: one puzzle per day (the same for everyone), the game type changes every day ----
// The order is fixed and separate from GRP, so new types don't change earlier days
const DTYPES=["classic","kasten","zahl","zwischen","sperr","doppelt","luecke","maske","quad"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dType=k=>DTYPES[Math.round(new Date(k+"T12:00:00").getTime()/864e5)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString(TXT.loc,{day:"numeric",month:"long"});
function makeDaily(k){let h=1779033703;for(const ch of"bt-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;
  const p=BM.generate(dType(k),"mittel","mittel",h>>>0);if(p)p.day=k;return p}
