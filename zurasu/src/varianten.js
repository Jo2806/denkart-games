// ---- Game types and drawing of the board ----
// n: name, d: short line in the list, r: rule at the top of the help
const MD={
  classic:{n:$t("Klassisch"),d:$t("Setze das Bild wieder zusammen"),r:""},
  daily:{n:$t("Tagesrätsel"),d:$t("Jeden Tag ein neues Rätsel"),r:$t("Jeden Tag ein neues Rätsel in Größe Mittel, die Spielvariante wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie.")},
  zahlen:{n:$t("Zahlen"),d:$t("Schiebe die Zahlen der Reihe nach"),r:$t("Schiebe die Zahlen in die richtige Reihenfolge: oben links die 1, unten rechts die Lücke.")},
  roll:{n:$t("Rollbild"),d:$t("Jede Kachel dreht sich beim Schieben"),r:$t("Jede Kachel rollt beim Schieben um eine Vierteldrehung weiter. Am richtigen Platz steht sie immer gerade.")},
  ring:{n:$t("Ring"),d:$t("Schiebe die Leitungen zu einem Ring"),r:$t("Alle Leitungen zusammen müssen einen einzigen geschlossenen Ring bilden. Wo er liegt und welche Form er hat, ist egal.")},
  summen:{n:$t("Summen"),d:$t("Jede Zeile und Spalte braucht ihre Summe"),r:$t("Am Rand steht groß, wie viel jede Zeile und jede Spalte zusammen ergeben muss. Klein darunter steht, wie viel es gerade ist. Die Lücke zählt als 0.")},
  mauern:{n:$t("Mauern"),d:$t("Durch eine Mauer passt keine Kachel"),r:$t("Durch eine Mauer kannst du nicht schieben. Die Zahlen müssen trotzdem in die richtige Reihenfolge.")},
  schienen:{n:$t("Schienen"),d:$t("Kacheln mit Pfeilen fahren nur in zwei Richtungen"),r:$t("Kacheln mit Pfeilen fahren nur in Pfeilrichtung. Sie bleiben also immer in ihrer Zeile oder in ihrer Spalte.")},
  gross:{n:$t("Große Kacheln"),d:$t("Ein Bild aus großen und kleinen Teilen"),r:$t("Das Bild besteht aus verschieden großen Teilen, und es gibt zwei Lücken. Ein großes Teil braucht Platz auf seiner ganzen Seite.")},
  zuege:{n:$t("Wenige Züge"),d:$t("Finde den kürzesten Weg"),r:$t("Du hast genau so viele Züge, wie der kürzeste Weg braucht. Jeder Umweg ist einer zu viel.")}};
// Order in the list and in the high scores: similar types together, from classic to exotic. [heading, types]
const GRP=[[$t("Original"),["classic","daily"]],[$t("Zahlen und Bilder"),["zahlen","roll"]],[$t("Andere Ziele"),["ring","summen"]],[$t("Hindernisse"),["mauern","schienen"]],[$t("Zum Tüfteln"),["gross","zuege"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
const SZ={klein:{n:$t("Klein")},mittel:{n:$t("Mittel##Größe")},gross:{n:$t("Groß")},mega:{n:$t("Mega")}},SZK=["klein","mittel","gross","mega"];
const szN=(m,z)=>z,szTx=(m,z)=>{const q=m==="gross"?[ZU.BIG[z].W,ZU.BIG[z].H]:ZU.SZ[z];return q[0]+"×"+q[1]},dimTx=p=>p.W+"×"+p.H;
// ---- Pictures ----
// Painted for this game, with motifs of the Fluent Emoji (Microsoft, MIT licence, see src/bilder/LIESMICH.md). Every picture is in the page once, all tiles point to it
const PIC=/*__BILDER__*/{},PICN={hafen:$t("Hafen bei Nacht"),riff:$t("Korallenriff"),dschungel:$t("Papagei im Dschungel"),schloss:$t("Schloss am Berg"),weltraum:$t("Reise ins Weltall"),wald:$t("Fuchs im Herbstwald"),
  safari:$t("Safari"),polar:$t("Am Nordpol"),dino:$t("Zeit der Dinosaurier"),rummel:$t("Auf dem Rummel"),hof:$t("Auf dem Bauernhof"),japan:$t("Kirschblüte in Japan")},PICK=Object.keys(PIC),hasPic=m=>m==="classic"||m==="roll"||m==="gross";
{const d=document.createElement("div");d.style.cssText="position:absolute;width:0;height:0;overflow:hidden";d.setAttribute("aria-hidden","true");d.innerHTML='<svg width="0" height="0"><defs>'+PICK.map(k=>'<image id="pc-'+k+'" width="100" height="100" href="'+PIC[k]+'"/>').join("")+"</defs></svg>";document.body.prepend(d)}
// ---- Drawing ----
const wf=x=>+(+x).toFixed(2);let CI=0;
// The tiles of a state: k key, x y w h where it is, gx gy where it belongs, t what stands on it
function tiles(p,s){if(p.ps)return p.ps.map((q,i)=>({k:i,x:s[i]%p.W,y:s[i]/p.W|0,w:q.w,h:q.h,gx:q.gx,gy:q.gy,t:""}));const G={},free=p.mode==="ring"||p.mode==="summen";if(!free)p.goal.forEach((t,c)=>{if(t)G[t]=c});
  return s.map((t,c)=>t?{k:free?c:t,c,x:c%p.W,y:c/p.W|0,w:1,h:1,gx:free?-1:G[t]%p.W,gy:free?-1:G[t]/p.W|0,t}:0).filter(q=>q)}
// quarter turns of a tile in "Rollbild"
const rollN=(p,q)=>p.mode==="roll"?(((q.x-q.gx)+(q.y-q.gy))%4+4)%4:0;
// The size of a cell in a board W wide, and the height of that board
const MRG=.1,boardU=(p,W,m)=>W/(p.W+2*(m||MRG)+(p.mode==="summen"?.8:0)),boardH=(p,W,m)=>boardU(p,W,m)*(p.H+2*(m||MRG)+(p.mode==="summen"?.8:0));
// The board. s: state, o: W width in px, done: solved, mini: small picture, gold: 0 = don't mark what is right, nr: numbers on the picture, hi: [cells] golden frame, arrow [x, y, direction]
function boardSVG(p,s,o={}){const ps=tiles(p,s),sm=p.mode==="summen",m=o.mini?.14:MRG,W=o.W||260,u=boardU(p,W,m),H=boardH(p,W,m),X=x=>(x+m)*u,pic=hasPic(p.mode)?p.pic:"",id="zc"+(++CI),L=p.mode==="ring"?ZU.lines(p,s):0,mark=o.gold!==0||o.done;
  const at=(x,y)=>ps.find(q=>x>=q.x&&x<q.x+q.w&&y>=q.y&&y<q.y+q.h),
    fit=(q,x,y)=>{if(!mark)return false;const r=at(x,y);return o.done&&x>=0&&y>=0&&x<p.W&&y<p.H||!!r&&!rollN(p,r)&&!rollN(p,q)&&r.x-r.gx===q.x-q.gx&&r.y-r.gy===q.y-q.gy},
    // a long side that fits only in part: close the joint cell by cell
    patch=(q,x0,y0,x1,y1,J)=>{let r="";const R=(x,y,w,h)=>r+='<rect x="'+wf(x)+'" y="'+wf(y)+'" width="'+wf(w)+'" height="'+wf(h)+'"/>',g=.03*u,a=.16*u;if(q.h>1)for(let i=0;i<q.h;i++){const y=X(q.y+i)+(i?-.3:g),h=u-(i&&i<q.h-1?0:g)+.3;if(!J[0]&&fit(q,q.x+q.w,q.y+i))R(x1-a,y,a+g+.3,h);if(!J[2]&&fit(q,q.x-1,q.y+i))R(x0-g-.3,y,a+g,h)}
      if(q.w>1)for(let i=0;i<q.w;i++){const x=X(q.x+i)+(i?-.3:g),w=u-(i&&i<q.w-1?0:g)+.3;if(!J[1]&&fit(q,q.x+i,q.y+q.h))R(x,y1-a,w,a+g+.3);if(!J[3]&&fit(q,q.x+i,q.y-1))R(x,y0-g-.3,w,a+g)}return r};
  // the picture covers the whole board and is cut at the sides where the board is not square
  const pk=Math.max(p.W,p.H)*u/100,use=(x,y,e)=>'<use href="#pc-'+pic+'" transform="'+(e||"")+"translate("+wf(x+(p.W*u-pk*100)/2)+" "+wf(y+(p.H*u-pk*100)/2)+") scale("+pk.toFixed(4)+')"/>';
  let df="",b='<rect x="'+wf(u*m*.35)+'" y="'+wf(u*m*.35)+'" width="'+wf(u*(p.W+m*1.3))+'" height="'+wf(u*(p.H+m*1.3))+'" rx="'+wf(u*.09)+'" fill="var(--zu-k)" stroke="var(--zu-r)" stroke-width="'+wf(Math.max(1,u*.022))+'"/>',top="";
  const tile=(q,x)=>{const g=.03*u,r=(o.mini?.07:.05)*u,J=[0,0,0,0];if(pic){const al=(n,f)=>[...Array(n).keys()].every(f);J[0]=al(q.h,i=>fit(q,q.x+q.w,q.y+i));J[1]=al(q.w,i=>fit(q,q.x+i,q.y+q.h));J[2]=al(q.h,i=>fit(q,q.x-1,q.y+i));J[3]=al(q.w,i=>fit(q,q.x+i,q.y-1))}
    const x0=X(q.x)+(J[2]?-.3:g),y0=X(q.y)+(J[3]?-.3:g),x1=X(q.x+q.w)-(J[0]?-.3:g),y1=X(q.y+q.h)-(J[1]?-.3:g),c=(a,d)=>J[a]||J[d]?0:r,tr=c(0,3),br=c(0,1),bl=c(2,1),tl=c(2,3),
      D="M"+wf(x0+tl)+" "+wf(y0)+"H"+wf(x1-tr)+"Q"+wf(x1)+" "+wf(y0)+" "+wf(x1)+" "+wf(y0+tr)+"V"+wf(y1-br)+"Q"+wf(x1)+" "+wf(y1)+" "+wf(x1-br)+" "+wf(y1)+"H"+wf(x0+bl)+"Q"+wf(x0)+" "+wf(y1)+" "+wf(x0)+" "+wf(y1-bl)+"V"+wf(y0+tl)+"Q"+wf(x0)+" "+wf(y0)+" "+wf(x0+tl)+" "+wf(y0)+"Z",cx=X(q.x+q.w/2),cy=X(q.y+q.h/2);
    let h="";
    if(pic){df+='<clipPath id="'+id+"c"+q.k+'"><path d="'+D+'"/>'+patch(q,x0,y0,x1,y1,J)+"</clipPath>";const n=rollN(p,q);h='<g clip-path="url(#'+id+"c"+q.k+')">'+use(X(q.x-q.gx),X(q.y-q.gy),n?"rotate("+n*90+" "+wf(cx)+" "+wf(cy)+") ":"")+"</g>";
      if(o.nr&&!o.done&&!x){const n=p.ps?q.k+1:q.t,f=u*.25,w=f*(n>9?1.5:1.05);h+='<rect x="'+wf(X(q.x)+u*.08)+'" y="'+wf(X(q.y)+u*.08)+'" width="'+wf(w)+'" height="'+wf(f*1.14)+'" rx="'+wf(u*.07)+'" fill="#1b1c1e" opacity=".78"/><text data-fix x="'+wf(X(q.x)+u*.08+w/2)+'" y="'+wf(X(q.y)+u*.08+f*.93)+'" font-size="'+wf(f)+'" fill="#fff">'+n+"</text>"}}
    else{const gold=mark&&(q.gx>=0?q.x===q.gx&&q.y===q.gy:o.done);h='<path d="'+D+'" fill="var(--zu-'+(gold?"g":"f")+')" stroke="var(--'+(gold?"gold":"zu-s")+')" stroke-width="'+wf(u*(o.mini?.035:.022))+'"/>';
      if(p.mode==="ring"){if(q.t!=="o"){const C=L.C[L.id[q.c]],col=!mark?"zu-w":C.loop&&!L.done?"zu-m":C.w.length>1?"gold":"zu-w",A=d=>[[1,0],[0,1],[-1,0],[0,-1]][d],[a,d]=[...q.t].map(Number),[ax,ay]=A(a),[bx,by]=A(d),e=.5*u;
        h+='<path d="M'+wf(cx+ax*e)+" "+wf(cy+ay*e)+((d-a)%2===0?"L":"Q"+wf(cx)+" "+wf(cy)+" ")+wf(cx+bx*e)+" "+wf(cy+by*e)+'" fill="none" stroke="var(--'+col+')" stroke-width="'+wf(u*(o.mini?.16:.12))+'"/>'}}
      else h+='<text x="'+wf(cx)+'" y="'+wf(cy+u*(o.mini?.185:.15))+'" font-size="'+wf(u*(o.mini?.52:.42))+'" fill="var(--'+(gold?"zu-o":"zu-n")+')">'+q.t+"</text>";
      const dr=p.dir&&p.dir[q.t];if(dr){const t=a=>{const k=u*(o.mini?.1:.075),dd=u*.39,c1=Math.cos(a),s1=Math.sin(a),Q=(l,w)=>wf(cx+c1*l-s1*w)+" "+wf(cy+s1*l+c1*w);return'<path d="M'+Q(dd+k*.4,0)+"L"+Q(dd-k*.7,k)+"L"+Q(dd-k*.7,-k)+'Z" fill="var(--'+(gold?"zu-o":"zu-m")+')"/>'};h+=dr==="h"?t(0)+t(Math.PI):t(Math.PI/2)+t(-Math.PI/2)}}
    return'<g class="tl'+(x||"")+'" data-k="'+q.k+'" data-x="'+q.x+'" data-y="'+q.y+'" data-w="'+q.w+'" data-h="'+q.h+'">'+h+"</g>"};
  for(const q of ps)b+=tile(q);
  // the last piece of the picture, which was the gap
  if(o.done&&pic){if(!p.ps)b+=tile({k:"z",x:p.W-1,y:p.H-1,w:1,h:1,gx:p.W-1,gy:p.H-1}," last");else b+=tile({k:"z",x:p.W-2,y:p.H-1,w:2,h:1,gx:p.W-2,gy:p.H-1}," last")}
  if(p.walls)for(const k of p.walls){const[a,c]=k.split("-").map(Number),ax=a%p.W,ay=a/p.W|0,d=c===a+1?"M"+wf(X(ax+1))+" "+wf(X(ay)+u*.03)+"v"+wf(u*.94):"M"+wf(X(ax)+u*.03)+" "+wf(X(ay+1))+"h"+wf(u*.94);
    top+='<path d="'+d+'" stroke="var(--zu-k)" stroke-width="'+wf(u*.16)+'" stroke-linecap="round"/><path d="'+d+'" stroke="var(--zu-m)" stroke-width="'+wf(u*.1)+'" stroke-linecap="round"/>'}
  if(sm){const lab=(x,y,t,v)=>{const ok=mark&&t===v;top+='<text x="'+wf(x)+'" y="'+wf(y+u*(o.mini?.15:ok?.12:.05))+'" font-size="'+wf(u*(o.mini?.42:.34))+'" fill="var(--'+(ok?"okn":"zu-o")+')">'+t+"</text>"+(ok||o.mini?"":'<text x="'+wf(x)+'" y="'+wf(y+u*.3)+'" font-size="'+wf(u*.21)+'" style="font-weight:500" fill="var(--zu-h)">'+v+"</text>")};
    for(let i=0;i<p.H;i++)lab(X(p.W)+u*.46,X(i+.5),p.row[i],ZU.rowS(p,s,i));for(let i=0;i<p.W;i++)lab(X(i+.5),X(p.H)+u*.46,p.col[i],ZU.colS(p,s,i))}
  if(o.hi)for(const[x,y]of o.hi)top+='<rect x="'+wf(X(x)+.03*u)+'" y="'+wf(X(y)+.03*u)+'" width="'+wf(.94*u)+'" height="'+wf(.94*u)+'" rx="'+wf(.05*u)+'" fill="none" stroke="var(--gold)" stroke-width="'+wf(u*.06)+'"/>';
  if(o.arrow){const[x,y,d]=o.arrow,cx=X(x+.5),cy=X(y+.5),l=u*.24,a='transform="rotate('+d*90+" "+wf(cx)+" "+wf(cy)+')" d="M'+wf(cx-l)+" "+wf(cy)+"h"+wf(2*l)+"m"+wf(-l*.8)+" "+wf(-l*.8)+"l"+wf(l*.8)+" "+wf(l*.8)+"l"+wf(-l*.8)+" "+wf(l*.8)+'" fill="none" stroke-linecap="round" stroke-linejoin="round"';top+="<path "+a+' stroke="var(--zu-k)" stroke-width="'+wf(u*.13)+'"/><path '+a+' stroke="var(--gold)" stroke-width="'+wf(u*.065)+'"/>'}
  return'<svg xmlns="http://www.w3.org/2000/svg" class="sb'+(o.mini?" mini":"")+'" viewBox="0 0 '+wf(W)+" "+wf(H)+'" width="'+wf(W)+'" height="'+wf(H)+'" data-w="'+p.W+'" data-h="'+p.H+'" data-ox="'+wf(X(0))+'" data-oy="'+wf(X(0))+'" data-u="'+wf(u)+'"><defs>'+df+"</defs>"+b+top+"</svg>"}
// Small puzzles for the pictures of the types and for the help: made by hand, so that they always look the same
const hand=(mode,rows,X={})=>{const s=rows.flat(),H=rows.length,W=rows[0].length;return Object.assign({mode,W,H,goal:[...Array(W*H-1).keys()].map(i=>i+1).concat(0),s0:s,pic:"hafen"},X)};
const HB=(pic)=>{const{W,H,P}=ZU.BIG.klein,M={};P.forEach((r,y)=>[...r].forEach((k,x)=>{if(k===".")return;const q=M[k]||(M[k]={k,gx:x,gy:y,w:1,h:1});q.w=Math.max(q.w,x-q.gx+1);q.h=Math.max(q.h,y-q.gy+1)}));const ps=Object.values(M);return{mode:"gross",W,H,ps,goal:ps.map(q=>q.gy*W+q.gx),s0:[0,5,8,6,7,11,9],pic}};
const sumP=(goal,s0)=>{const p={mode:"summen",W:3,H:3,goal,s0};p.row=[0,1,2].map(y=>ZU.rowS(p,goal,y));p.col=[0,1,2].map(x=>ZU.colS(p,goal,x));return p};
const MINI={classic:()=>hand("classic",[[1,2,3],[4,5,0],[7,8,6]]),zahlen:()=>hand("zahlen",[[1,2,3],[4,8,5],[7,0,6]]),roll:()=>hand("roll",[[1,2,3],[5,0,6],[4,7,8]],{pic:"wald"}),
  ring:()=>hand("ring",[["01","02","12"],["13","o",0],["03","02","23"]],{goal:["01","02","12","13","o","13","03","02","23"],n:8}),summen:()=>sumP([4,1,7,2,9,3,5,6,0],[4,1,7,2,0,3,5,9,6]),
  mauern:()=>hand("mauern",[[1,2,3],[4,0,6],[7,5,8]],{walls:["1-4","5-8","3-4"]}),schienen:()=>hand("schienen",[[1,2,3],[4,0,5],[7,8,6]],{dir:{5:"h",2:"v",6:"v",7:"h"}}),gross:()=>HB("schloss"),zuege:()=>hand("zuege",[[1,2,3],[4,5,6],[0,7,8]])};
// Small pictures of the types for the list, the start screen and the high scores
function miniSVG(k){if(k==="daily")k=dType(dKey());const p=MINI[k]();let s=boardSVG(p,p.s0,{W:100,mini:1});
  if(k==="zuege")s=s.replace(/<\/svg>$/,'<circle cx="79" cy="79" r="18" fill="var(--gold)" stroke="var(--zu-k)" stroke-width="3"/><text x="79" y="86.500" font-size="22" style="fill:#1b1c1e">2</text></svg>');return s}
// ---- Tagesrätsel: one puzzle per day (the same for everyone), the game type changes every day ----
// The order is fixed and separate from GRP, so new types don't change earlier days
const DTYPES=["classic","ring","mauern","roll","summen","zahlen","gross","schienen","zuege"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dType=k=>DTYPES[Math.round(new Date(k+"T12:00:00").getTime()/864e5)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString(TXT.loc,{day:"numeric",month:"long"});
const dArg=k=>{let h=1779033703;for(const ch of"zu-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;return[dType(k),"mittel","mittel",h>>>0]};
