// ---- Game types and drawing of the board ----
// n: name, d: short line in the list, r: rule at the top of the help
const MD={
  classic:{n:$t("Klassisch"),d:$t("Striche drehen, bis alle Zahlen stimmen"),r:""},
  daily:{n:$t("Tagesrätsel"),d:$t("Jeden Tag ein neues Rätsel"),r:$t("Jeden Tag ein neues Rätsel in Größe Mittel, die Spielvariante wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie.")},
  farben:{n:$t("Zwei Farben"),d:$t("Jede Zahl zählt nur ihre Farbe"),r:$t("Jede Kachel hat eine von zwei Farben. Eine Zahl zählt nur die Striche in Kacheln ihrer Farbe. Ringe sind auch gemischt verboten.")},
  daneben:{n:$t("Knapp daneben"),d:$t("Jede Zahl liegt um genau 1 daneben"),r:$t("Keine Zahl stimmt: Jede ist um genau 1 zu groß oder zu klein. Bei einer 2 kommen also 1 oder 3 Striche an.")},
  laenge:{n:$t("Lange Linien"),d:$t("Zahlen im Karo zählen die ganze Linie"),r:$t("Eine Zahl im Karo sagt, wie viele Striche dort insgesamt zusammenhängen, mit allen Abzweigungen. Die runden Zahlen gelten wie sonst.")},
  ziele:{n:$t("Zielpunkte"),d:$t("Gleiche Zeichen hängen zusammen"),r:$t("Gleiche Zeichen müssen über Striche miteinander verbunden sein. Verschiedene Zeichen dürfen nie zusammenhängen.")},
  luecken:{n:$t("Lücken"),d:$t("In jeder Zeile bleibt eine Kachel leer"),r:$t("In jeder Zeile bleibt genau eine Kachel ohne Strich. Der dritte Tipp setzt dort einen Punkt.")},
  koppeln:{n:$t("Gekoppelt"),d:$t("Gleiche Buchstaben liegen gleich"),r:$t("In Kacheln mit demselben Buchstaben liegt der Strich immer gleich. Drehst du einen, dreht sich der andere mit.")},
  rundum:{n:$t("Rundum"),d:$t("Links und rechts hängen zusammen"),r:$t("Der linke und der rechte Rand gehören zusammen, dort laufen die Striche weiter. Auch ein Ring ganz herum ist verboten. Die Zahlen am Rand stehen deshalb auf beiden Seiten.")},
  rauten:{n:$t("Rauten"),d:$t("Drei Rauten bilden ein Sechseck"),r:$t("Die Kacheln sind Rauten, der Strich liegt längs oder quer. An manchen Ecken treffen sich sechs Rauten, an anderen nur drei.")}};
// Order in the list and in the high scores: similar types together, from classic to exotic. [heading, types]
const GRP=[[$t("Original"),["classic","daily"]],[$t("Andere Zahlen"),["farben","daneben"]],[$t("Lange Wege"),["laenge","ziele"]],[$t("Besondere Kacheln"),["luecken","koppeln"]],[$t("Ganz anders"),["rundum","rauten"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
const SZ={klein:{n:$t("Klein"),t:"5×5",r:24},mittel:{n:$t("Mittel##Größe"),t:"7×7",r:54},gross:{n:$t("Groß"),t:"8×10",r:96},mega:{n:$t("Mega"),t:"10×13",r:150}},SZK=["klein","mittel","gross","mega"];
// Size for the generator: 0 to 3
const szOf=(m,z)=>SZK.indexOf(z);
const dimTx=p=>p.mode==="rauten"?String(p.sol.length):p.w+"×"+p.h,szTx=(m,z)=>m==="rauten"?String(SZ[z].r):SZ[z].t;
// ---- State: one number per tile. 0 open, 1 the stroke \ (Rauten: along), 2 the stroke / (Rauten: across), 3 the point of an empty tile (Lücken),
// +4 while it is only a guess. Given strokes are not in it ----
const optOf=s=>s?(s&3)-1:null,valAt=(p,st,i)=>p.giv[i]!=null?p.giv[i]:optOf(st[i]),stOf=o=>o+1;
// Solved state
const solSt=p=>p.sol.map((x,i)=>p.giv[i]!=null?0:x+1);
// ---- Drawing. One tile is one unit wide; MG: room around the board for the numbers at the edge ----
const MG=.3,bf=x=>+(+x).toFixed(3),isR=p=>p.mode==="rauten";
const EXT={},extOf=p=>{const k=p.mode+p.w+"x"+p.h;if(!EXT[k]){const q=SL.open(p).T.flatMap(t=>t.q);EXT[k]=[Math.max(...q.map(c=>c[0])),Math.max(...q.map(c=>c[1]))]}return EXT[k]};
const dimOf=p=>extOf(p).map(v=>v+2*MG),midOf=t=>[(t.q[0][0]+t.q[2][0])/2,(t.q[0][1]+t.q[2][1])/2],posOf=(p,i)=>midOf(SL.open(p).T[i]).map(v=>v+MG);
const bt=(x,y,t,s,c)=>'<text class="nnx" x="'+bf(x)+'" y="'+bf(y+s*.355)+'" font-size="'+bf(s)+'" fill="'+c+'">'+t+"</text>";
const PT=a=>a.map((c,i)=>(i?"L":"M")+bf(c[0])+" "+bf(c[1])).join(""),inset=(t,d)=>{const[x,y]=midOf(t);return PT(t.q.map(c=>[x+(c[0]-x)*(1-d),y+(c[1]-y)*(1-d)]))+"Z"};
// Signs of Zielpunkte: star, triangle, square, diamond
const SGN=['M0-.17L.05-.055L.17-.05L.075 .03L.105 .15L0 .08L-.105 .15L-.075 .03L-.17-.05L-.05-.055Z','M0-.15L.155 .115H-.155Z','M-.12-.12H.12V.12H-.12Z','M0-.16L.16 0L0 .16L-.16 0Z'],SGC=["var(--nna)","var(--nnk)","var(--nnd)","var(--nnc)"],TCO=["var(--nn1)","var(--nn2)"];
// Everything that hangs together at corner v: number of strokes, and whether nothing can be added any more
function lineAt(q,V,v){const S=new Set([v]),E=new Set(),Q=[v];while(Q.length)for(const i of q.V[Q.pop()].t){const o=V[i]!=null&&q.T[i].o[V[i]];if(o&&!E.has(i)&&(S.has(o[0])||S.has(o[1]))){E.add(i);for(const x of o)if(!S.has(x)){S.add(x);Q.push(x)}}}
  return{n:E.size,S,E,shut:[...S].every(c=>q.V[c].t.every(i=>V[i]!=null))}}
// Tiles whose strokes lie on a closed ring
function rings(q,V){const E=new Set(),d=q.V.map(()=>0),R=new Set();q.T.forEach((t,i)=>{const o=V[i]!=null&&t.o[V[i]];if(o){E.add(i);d[o[0]]++;d[o[1]]++}});
  for(let ch=1;ch;){ch=0;for(const i of E){const o=q.T[i].o[V[i]];if(d[o[0]]<2||d[o[1]]<2){E.delete(i);d[o[0]]--;d[o[1]]--;ch=1}}}
  for(const i of E){const[a,b]=q.T[i].o[V[i]],S=new Set([a]),Q=[a];while(Q.length&&!S.has(b)){const c=Q.pop();for(const j of q.V[c].t)if(j!==i&&E.has(j)){const o=q.T[j].o[V[j]];if(o.includes(c)){const x=o[0]===c?o[1]:o[0];if(!S.has(x)){S.add(x);Q.push(x)}}}}if(S.has(b))R.add(i)}
  return R}
// A number: "ok" reached, "no" no longer possible, "" open
function numAt(q,V,v){const z=q.N.get(v);if(z.k==="s"){const l=lineAt(q,V,v);return l.n>z.n||l.shut&&l.n<z.n?"no":l.n===z.n&&l.shut?"ok":""}
  let n=0,o=0;for(const i of q.V[v].t)if(z.c==null||q.col[i]===z.c){if(V[i]==null)o++;else{const x=q.T[i].o[V[i]];if(x&&x.includes(v))n++}}
  if(z.k==="l")return n>z.n+1||n+o<z.n-1||!o&&n===z.n?"no":!o?"ok":"";return n>z.n||n+o<z.n?"no":n===z.n&&(n||!o)?"ok":""}
// opt: u px per unit, won, err / hin: sets of tiles, bad: mark in red what breaks a rule (setting), tn: Map of tiles that were just turned or laid ("t" / "n"), m: small picture
function boardSVG(p,st,opt){opt=opt||{};const m=opt.m,u=opt.u||40,q=SL.open(p),R=isR(p),[X,Y]=extOf(p),V=q.T.map((_,i)=>valAt(p,st,i)),bad=opt.bad&&!opt.won&&!m,red=bad?rings(q,V):new Set(),k=R?.72:1;let s="",l="",n="";
  q.T.forEach((t,i)=>{const v=V[i],c=p.col?TCO[p.col[i]]:null,[x,y]=midOf(t),g=st[i]>3;
    s+=v===2?m?"":'<path d="'+inset(t,.1)+'" fill="none" stroke="var(--nnl)" stroke-width=".03" stroke-dasharray=".09 .07"/>':'<path d="'+inset(t,m?.14:R?.09:.12)+'" fill="'+(c||"var(--nnt)")+'"'+(c?' fill-opacity=".15"':"")+' stroke="'+(c||"var(--nnt)")+'"'+(c?' stroke-opacity=".5"':"")+' stroke-width="'+(c||R?.03:.08)+'" stroke-linejoin="round"/>';
    if(v===2){const two=bad&&q.T.some((z,j)=>j!==i&&z.r===t.r&&V[j]===2);l+='<circle cx="'+bf(x)+'" cy="'+bf(y)+'" r="'+(m?.1:.075)+'" fill="'+(two?"var(--nnr)":g?"var(--nng)":"var(--nna)")+'"/>'}
    else if(v!=null){const a=t.q[v],b=t.q[v+2],r=red.has(i),co=r?"var(--nnr)":p.giv[i]!=null?"var(--nnb)":g?"var(--nng)":c||"var(--nna)",mv=opt.tn&&opt.tn.get(i),f=mv==="t"?R?v?1.732:.577:1:0;
      l+='<g class="nnc" transform="translate('+bf(x)+" "+bf(y)+')"><path d="'+PT([[a[0]-x,a[1]-y],[b[0]-x,b[1]-y]])+'" stroke="'+co+'" stroke-width="'+bf((m?.15:r?.125:.1)*k)+'" stroke-linecap="round" fill="none"'+(g&&c?' stroke-dasharray=".02 .19"':"")+(mv?' class="nn-'+mv+'"'+(f?' style="--f:'+f+'"':""):opt.anim?' class="lo" style="--w:'+(.3+i*.12).toFixed(2)+'s"':"")+"/></g>"}
    if(p.grp){const j=p.grp.findIndex(z=>z.includes(i));if(j>=0)n+=bt(x+.28,y,String.fromCharCode(65+j),m?.42:.28,"var(--nnx)")}
    for(const[S,cl]of[[opt.hin,"ahi"],[opt.err,"aer"]])if(S&&S.has(i))n+='<path class="'+cl+'" d="'+inset(t,.1)+'" stroke-width=".055" stroke-linejoin="round"/>'});
  const C=[];q.V.forEach((v,i)=>{C.push([i,v.x,v.y]);if(p.mode==="rundum"&&!v.x)C.push([i,p.w,v.y])});const r=(m?.27:.235)*(R?.66:1);
  const sgBad=v=>{if(!bad)return false;const S=lineAt(q,V,v),k=q.sy.get(v);return[...q.sy].some(([c,z])=>z!==k&&S.S.has(c))||S.shut&&[...q.sy].some(([c,z])=>z===k&&!S.S.has(c))},sgOk=v=>!m&&[...q.sy].every(([c,z])=>c===v||z!==q.sy.get(v)||lineAt(q,V,v).S.has(c));
  // Every number and sign is a group of its own: the success animation moves them
  const num=h=>{n+='<g class="nnn">'+h+"</g>"};
  for(const[i,x,y]of C){const z=q.N.get(i);
    if(q.sy&&q.sy.has(i)){const j=q.sy.get(i),b=sgBad(i),ok=!b&&sgOk(i);num('<circle cx="'+bf(x)+'" cy="'+bf(y)+'" r="'+bf(r*1.08)+'" fill="var(--nnn)" stroke="'+(b?"var(--nnr)":ok?"var(--okn)":SGC[j])+'" stroke-width="'+(m?.06:b||ok?.05:.035)+'"/>'+(ok?'<circle cx="'+bf(x)+'" cy="'+bf(y)+'" r="'+bf(r*1.08)+'" fill="var(--okt)"/>':"")+'<path d="'+SGN[j]+'" transform="translate('+bf(x)+" "+bf(y)+") scale("+(m?1.1:.95)+')" fill="'+SGC[j]+'"/>');continue}
    if(!z){if(!m)s+='<circle cx="'+bf(x)+'" cy="'+bf(y)+'" r=".04" fill="var(--nnh)"/>';continue}
    const a=m?"":numAt(q,V,i),ok=a==="ok",no=a==="no"&&bad,co=z.c!=null?TCO[z.c]:null,tc=no?"var(--nnr)":ok?"var(--okn)":co||"var(--nnx)";
    if(z.k==="s"){const w=r*1.42,d='d="M'+bf(x)+" "+bf(y-w)+"L"+bf(x+w)+" "+bf(y)+"L"+bf(x)+" "+bf(y+w)+"L"+bf(x-w)+" "+bf(y)+'Z"';num("<path "+d+' fill="var(--nnn)"/><path '+d+' fill="'+(ok?"var(--okt)":"none")+'" stroke="'+(no?"var(--nnr)":ok?"var(--okn)":"var(--nnz)")+'" stroke-width="'+(m?.06:.04)+'" stroke-linejoin="round"/>'+bt(x,y,z.n,m?.4:.33,tc));continue}
    num('<circle cx="'+bf(x)+'" cy="'+bf(y)+'" r="'+bf(r)+'" fill="var(--nnn)" stroke="'+(co||(no?"var(--nnr)":ok?"var(--okn)":"var(--nnh)"))+'" stroke-width="'+(m?.05:co?.04:.025)+'"/>'+(ok?'<circle cx="'+bf(x)+'" cy="'+bf(y)+'" r="'+bf(r)+'" fill="var(--okt)"/>':"")+bt(x,y,z.n,(m?.4:.33)*(R?.7:1),tc))}
  if(p.mode==="rundum")for(const x of[0,p.w])s+='<path d="M'+x+" 0V"+Y+'" stroke="var(--nnz)" stroke-width="'+(m?.09:.045)+'" stroke-dasharray="'+(m?".2 .14":".12 .09")+'"/>';
  let B=[-MG,-MG,X+2*MG,Y+2*MG];if(m){const z=Math.max(B[2],B[3])+.12;B=[X/2-z/2,Y/2-z/2,z,z]}
  return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+B.map(v=>bf(v*u)).join(" ")+'" class="nn'+(m?" mini":"")+'"'+(m?' width="70" height="70"':"")+'><g transform="scale('+u+')">'+s+l+n+"</g></svg>"}
// ---- Small pictures of the types, for the list, the start screen (anim: one stroke after another) and the high scores ----
const MNP={};
function miniP(k){if(MNP[k])return MNP[k];const R=k==="rauten",a=R?2:3,seed={classic:1,farben:4,daneben:3,laenge:5,ziele:6,luecken:7,koppeln:8,rundum:9,rauten:2}[k]*100;
  // The first filling without a ring in which the numbers show what the type is about
  for(let sd=seed;;sd++){const q=SL.board(k,a,a),g=SL.fill(q,SL.rng(sd));if(!g)continue;const p={mode:k,w:a,h:a,sol:g,giv:g.map(()=>null),N:[]},at=(x,y)=>q.V.findIndex(v=>v.x===x&&v.y===y),num=(x,y,c,d,z)=>{q.col=p.col;const v=at(x,y),n=SL.deg(q,g,v,c)+(d||0);p.N.push([v,n,z||"n",c]);return n};
    if(k==="classic"){if(num(1,1)!==3)continue;num(2,2)}
    else if(k==="farben"){p.col=[0,1,1,0,0,1,1,0,0];if(!num(1,1,0)||!num(2,2,1))continue}
    else if(k==="daneben"){if([num(1,1,null,1,"l"),num(2,1,null,-1,"l"),num(1,2,null,-1,"l"),num(2,2,null,1,"l")].some(n=>n<1||n>4))continue}
    else if(k==="laenge"){const v=at(1,2),n=lineAt(q,g,v).n;if(n<4||n>5)continue;p.N.push([v,n,"s"])}
    else if(k==="ziele"){const c=(a,b,d,e)=>q.comp[at(a,b)]===q.comp[at(d,e)];if(!c(0,0,3,3)||!c(0,1,2,3))continue;p.sy=[[at(0,0),0],[at(3,3),0],[at(0,1),1],[at(2,3),1]]}
    else if(k==="luecken"){if(new Set([0,3,6].map(y=>g.slice(y,y+3).indexOf(2))).size<3||num(1,1)<2)continue}
    else if(k==="koppeln"){if(g[0]!==g[8]||g[2]!==g[6]||g[0]===g[2])continue;p.grp=[[0,8],[2,6]]}
    else if(k==="rundum"){if(num(0,1)<2)continue;num(1,2)}
    return MNP[k]=p}}
function miniSVG(k,anim){if(k==="daily")k=dType(dKey());const p=miniP(k);return boardSVG(p,solSt(p),{m:1,u:14,anim})}
// ---- Tagesrätsel: one puzzle per day (the same for everyone), the game type changes every day ----
// The order is fixed and separate from GRP, so new types don't change earlier days
const DTYPES=["classic","farben","rundum","luecken","laenge","rauten","daneben","koppeln","ziele"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dType=k=>DTYPES[Math.round(new Date(k+"T12:00:00").getTime()/864e5)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString(TXT.loc,{day:"numeric",month:"long"});
function makeDaily(k){let h=1779033703;for(const ch of"nn-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;
  const m=dType(k),p=SL.gen(m,szOf(m,"mittel"),"mittel",h>>>0);if(p)p.day=k;return p}
