// ---- Game types and drawing of the board ----
// n: name, d: short line in the list, r: rule at the top of the help
const MD={
  classic:{n:$t("Klassisch"),d:$t("Viren mit Firewalls aufhalten"),r:""},
  daily:{n:$t("Tagesrätsel"),d:$t("Jeden Tag ein neues Rätsel"),r:$t("Jeden Tag ein neues Rätsel in Größe Mittel, die Spielvariante wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie.")},
  rand:{n:$t("Randzahlen"),d:$t("Der Rand zählt die Firewalls"),r:$t("Die Zahl am Rand sagt, wie viele Firewalls in dieser Zeile oder Spalte stehen.")},
  tabu:{n:$t("Kabelschacht"),d:$t("Auf manche Felder passt keine Firewall"),r:$t("Auf schraffierte Felder passt keine Firewall. Viren und Netz laufen dort ganz normal hindurch.")},
  zwei:{n:$t("Zwei Arten"),d:$t("Rote und violette Viren trennen"),r:$t("Es gibt rote und violette Viren. Sie dürfen keinen Computer erreichen, und auch die beiden Arten dürfen sich nirgends treffen.")},
  ecke:{n:$t("Über Eck"),d:$t("Viren springen auch schräg weiter"),r:$t("Viren kommen auch schräg weiter, sogar zwischen zwei Firewalls oder Schränken hindurch, die sich nur an der Ecke berühren. Die Computer sind weiterhin nur waagrecht und senkrecht verbunden.")},
  ausbruch:{n:$t("Ausbruch"),d:$t("Nach jedem Zug breiten sich Viren aus"),r:$t("Jeden Tag setzt du eine Firewall, danach breiten sich die Viren um ein Feld aus. Gestrichelte Ringe zeigen, wohin sie als Nächstes kommen. Schütze alle Computer. Verbunden bleiben müssen sie hier nicht, und oft gibt es mehrere Lösungen.")},
  umbau:{n:$t("Umbauen"),d:$t("Einige Firewalls stehen falsch"),r:$t("Alle Firewalls stehen schon da, aber einige davon falsch. Oben steht, wie viele du umsetzen musst. Die anderen bleiben, wo sie sind.")},
  waben:{n:$t("Waben"),d:$t("Sechsecke mit sechs Nachbarn"),r:$t("Jedes Feld hat bis zu sechs Nachbarn. Viren und Netz laufen in alle sechs Richtungen.")},
  leitung:{n:$t("Leitungen"),d:$t("Viren folgen den Leitungen im Netz"),r:$t("Statt eines Rasters gibt es ein Netz. Viren und Computer sind nur entlang der Leitungen verbunden. Firewalls setzt du auf die Knoten.")}};
// Order in the list and in the high scores: similar types together, from classic to exotic. [heading, types]
const GRP=[[$t("Original"),["classic","daily"]],[$t("Andere Vorgaben"),["rand","tabu"]],[$t("Andere Viren"),["zwei","ecke"]],[$t("In Bewegung"),["ausbruch","umbau"]],[$t("Andere Netze"),["waben","leitung"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
const SZ={klein:{n:$t("Klein"),w:6},mittel:{n:$t("Mittel##Größe"),w:8},gross:{n:$t("Groß"),w:10},mega:{n:$t("Mega"),w:12}},SZK=["klein","mittel","gross","mega"];
// Side of the board; Waben: side of the big hexagon (19, 37, 61, 91 cells)
const szOf=(m,z)=>m==="waben"?SZK.indexOf(z)+3:SZ[z].w,cellsOf=(m,n)=>m==="waben"?3*n*(n-1)+1:n*n;
const dimTx=p=>p.mode==="waben"?$t("{n} Waben",{n:p.K.length}):p.n+"×"+p.n,szTx=(m,z)=>m==="waben"?String(cellsOf(m,szOf(m,z))):SZ[z].w+"×"+SZ[z].w;
// ---- State: one number per cell. 0 empty, 1 firewall, 2 cross (no firewall here). Ausbruch: 10 + day on which the firewall was set ----
const isW=v=>v===1||v>9,wallsOf=(p,st)=>{const r=[];st.forEach((v,i)=>{if(isW(v))r.push(i)});return p.mode==="ausbruch"?r.sort((a,b)=>st[a]-st[b]):r};
const solSt=p=>p.K.map((_,i)=>p.S.includes(i)?1:0),startSt=p=>p.K.map((_,i)=>p.W&&p.W.includes(i)?1:0);
// Where the viruses get to: 0 clean, 1 red, 2 violet, 3 both. Ausbruch: only as far as today (nxt: the cells of tomorrow)
const spreadOf=(p,S)=>{if(p.mode!=="ausbruch")return{inf:VS.sick(VS.open(p),S)};const r=VS.run(p,S);return{...r,inf:r.inf.map(x=>x?1:0)}};
// ---- Drawing. One cell is one unit wide; HD: room for the numbers at the top and on the left (Randzahlen) ----
const bf=x=>+(+x).toFixed(3),bt=(x,y,t,s,c)=>'<text class="vst" x="'+bf(x)+'" y="'+bf(y+s*.355)+'" font-size="'+s+'" fill="'+c+'">'+t+"</text>",vG=(x,y,t)=>'<g transform="translate('+bf(x)+" "+bf(y)+')">'+t+"</g>";
const isH=p=>p.mode==="waben",isL=p=>p.mode==="leitung",HD=p=>p.mode==="rand"?.86:0,EC=()=>.41,dimOf=p=>isH(p)?[2*p.n-1,(2*p.n-2)*.866+1.155]:[p.n+HD(p),p.n+HD(p)];
const posOf=(p,i)=>{const c=VS.fr(p).C[i],h=HD(p);return isH(p)?[c.x/2+.5,c.y*.866+.577]:isL(p)?[c.x+.5+c.j[0],c.y+.5+c.j[1]]:[h+c.x+.5,h+c.y+.5]};
const hexP=r=>"M"+[0,1,2,3,4,5].map(i=>bf(r*Math.sin(i*Math.PI/3))+" "+bf(-r*Math.cos(i*Math.PI/3))).join("L")+"Z";
// The signs, all drawn around 0 0. m: small picture
const wallS=(o={})=>{const c=o.c||"var(--vsw)",q=o.m?.075:.05;return'<rect x="-.36" y="-.31" width=".72" height=".62" rx=".09" fill="'+(o.ghost?"none":"var(--vsf)")+'" stroke="'+c+'" stroke-width="'+q+'"'+(o.ghost?' stroke-dasharray=".1 .08" opacity=".75"':"")+"/>"+(o.ghost?"":'<path d="M-.36-.105H.36M-.36 .105H.36M0-.31V-.105M-.17-.105V.105M.17-.105V.105M0 .105V.31" fill="none" stroke="'+c+'" stroke-width="'+q*.8+'"/>')};
const virusS=(two,m)=>{const c=two?"var(--vsb)":"var(--vsa)";let s="",d="";for(let i=0;i<8;i++){const a=i*Math.PI/4,x=Math.cos(a),y=Math.sin(a);s+="M"+bf(x*.2)+" "+bf(y*.2)+"L"+bf(x*.33)+" "+bf(y*.33);if(!m)d+='<circle cx="'+bf(x*.345)+'" cy="'+bf(y*.345)+'" r=".038" fill="'+c+'"/>'}
  return'<path d="'+s+'" stroke="'+c+'" stroke-width="'+(m?.08:.055)+'" stroke-linecap="round"/>'+d+'<circle r=".215" fill="'+c+'"/><circle cx="-.07" cy="-.05" r=".045" fill="var(--vsk)"/><circle cx=".08" cy=".07" r=".045" fill="var(--vsk)"/>'};
// st: 0 clean, 1 red virus, 2 violet virus
const pcS=(st,m)=>{const c=st===2?"var(--vsb)":st?"var(--vsa)":"var(--vst)",q=m?.09:.055;return'<rect x="-.31" y="-.29" width=".62" height=".43" rx=".07" fill="var(--vsk)" stroke="'+c+'" stroke-width="'+q+'"/><path d="M0 .14V.27M-.15 .28H.15" stroke="'+c+'" stroke-width="'+q+'" stroke-linecap="round"/>'+
  (st?'<path d="M-.08-.155l.16 .16m0-.16l-.16 .16" stroke="'+c+'" stroke-width=".055" stroke-linecap="round"/>':m?"":'<path d="M-.17-.02L-.09-.075L-.17-.13" fill="none" stroke="'+c+'" stroke-width=".04" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>')};
const rackS=m=>'<rect x="-.4" y="-.4" width=".8" height=".8" rx=".13" fill="var(--vsr)"/>'+(m?"":'<path d="M-.22-.14H.08M-.22 .02H.08M-.22 .18H.08" stroke="var(--vsh)" stroke-width=".05" stroke-linecap="round"/>'+[-.14,.02,.18].map(y=>'<circle cx=".22" cy="'+y+'" r=".03" fill="var(--vsh)"/>').join(""));
const tabuS=m=>'<path d="'+(m?"M-.34 .1L.1-.34M-.34 .34L.34-.34M-.1 .34L.34-.1":"M-.4-.1L-.1-.4M-.4 .15L.15-.4M-.4 .4L.4-.4M-.15 .4L.4-.15M.1 .4L.4 .1")+'" stroke="var(--vsh)" stroke-width="'+(m?.07:.04)+'" stroke-linecap="round" opacity=".8"/>';
const crossS='<path d="M-.13-.13L.13 .13M.13-.13L-.13 .13" stroke="var(--vsk)" stroke-width=".17" stroke-linecap="round"/><path d="M-.13-.13L.13 .13M.13-.13L-.13 .13" stroke="var(--vst)" stroke-width=".055" stroke-linecap="round"/>',ringS='<circle r=".15" fill="none" stroke="var(--vsa)" stroke-width=".05" stroke-dasharray=".09 .067"/>';
// Shortest way of a virus to cell to (a computer, or a virus of the other kind); null if none gets there
function roadTo(p,S,to){const f=VS.fr(p),w=new Set(S),d=new Map(),q=[];p.K.forEach((x,i)=>{if(x>2&&x!==p.K[to]){d.set(i,-1);q.push(i)}});
  for(let i=0;i<q.length;i++)for(const b of f.A[q[i]])if(!d.has(b)&&p.K[b]!==1&&!w.has(b)){d.set(b,q[i]);if(b===to){const r=[];for(let c=b;c>=0;c=d.get(c))r.push(c);return r}q.push(b)}return null}
// Ways through the network from computer a (first one if missing) to all others that can be reached
function netOf(p,S,a){const f=VS.fr(p),w=new Set(S);if(a==null)a=p.K.indexOf(2);const d=new Map([[a,-1]]),q=[a];for(let i=0;i<q.length;i++)for(const b of f.B[q[i]])if(!d.has(b)&&p.K[b]!==1&&!w.has(b)){d.set(b,q[i]);q.push(b)}
  return p.K.flatMap((x,i)=>{if(x!==2||i===a||!d.has(i))return[];const r=[];for(let c=i;c>=0;c=d.get(c))r.push(c);return[r]})}
// Firewalls per row or column (Randzahlen)
const cntOf=(p,S,row)=>{const r=Array(p.n).fill(0),C=VS.fr(p).C;S.forEach(i=>r[row?C[i].y:C[i].x]++);return r};
// opt: u px per cell, won, err / hin: sets of cells, road: way of a virus, net: ways through the network, th: 0 = do not show where the viruses get to (setting), bare: no edge, m: small picture, anim: signs come one after another, x: more on top
function boardSVG(p,st,opt){opt=opt||{};const m=opt.m,u=opt.u||40,F=VS.fr(p),N=p.K.length,n=p.n,hx=isH(p),lt=isL(p),h=opt.bare?0:HD(p),off=h-HD(p),[W,H]=dimOf(p).map(v=>v+off),S=wallsOf(p,st),w=new Set(S),sp=spreadOf(p,S),th=opt.th!==0||p.mode==="ausbruch",I=th?sp.inf:p.K.map(x=>x===3?1:x===4?2:0),old=p.W&&!opt.won&&!m?p.W.filter(i=>!w.has(i)):[];let s="",e="";
  const at=i=>{const[a,b]=posOf(p,i);return[a+off,b+off]},col=i=>I[i]===2?"var(--vsb)":"var(--vsa)",way=l=>"M"+l.map(i=>at(i).map(bf).join(" ")).join("L");
  if(hx)for(let i=0;i<N;i++)s+=vG(...at(i),'<path d="'+hexP(.577)+'" fill="none" stroke="var(--vsg)" stroke-width="'+(m?.05:.035)+'"/>');
  else if(lt)s+='<path d="'+F.A.map((l,i)=>l.map(q=>q<i||p.K[i]===1||p.K[q]===1?"":way([i,q])).join("")).join("")+'" fill="none" stroke="var(--vsl)" stroke-width="'+(m?.07:.045)+'" stroke-linecap="round"/>';
  else{let d="";for(let a=1;a<n;a++)d+="M"+bf(h+a)+" "+h+"v"+n+"M"+h+" "+bf(h+a)+"h"+n;s+='<path d="'+d+'" stroke="var(--vsg)" stroke-width="'+(m?.05:.03)+'"/><rect x="'+h+'" y="'+h+'" width="'+n+'" height="'+n+'" rx=".12" fill="none" stroke="var(--vsl)" stroke-width="'+(m?.09:.055)+'"/>'}
  if(m&&!lt)for(let i=0;i<N;i++)if(I[i])s+=vG(...at(i),(hx?'<path d="'+hexP(.577)+'"':'<rect x="-.5" y="-.5" width="1" height="1"')+' fill="'+col(i)+'" opacity=".26"/>');
  // Threads from the viruses to every cell they reach (Jo, 2026-12-31: look A)
  if(!m||lt){const D={1:"",2:""};for(const g of[1,2]){const seen=new Set(),q=[];p.K.forEach((x,i)=>{if(x===g+2){seen.add(i);q.push(i)}});
      for(let z=0;z<q.length;z++)for(const b of F.A[q[z]])if(I[b]&g&&!seen.has(b)){seen.add(b);q.push(b);D[g]+=way([q[z],b])}}
    for(const g of[1,2])if(D[g])s+='<path class="vsy" d="'+D[g]+'" fill="none" stroke="'+(g===2?"var(--vsb)":"var(--vsa)")+'" stroke-width="'+(m?.1:.05)+'" stroke-linecap="round"'+(m?"":' opacity=".75"')+(p.mode==="zwei"&&!m?' transform="translate('+(g===2?".032 .032":"-.032 -.032")+')"':"")+"/>"}
  if(opt.net)s+='<path class="vsn" d="'+opt.net.map(way).join("")+'" fill="none" stroke="var(--okn)" stroke-width=".075" stroke-linecap="round" stroke-linejoin="round"/>';
  if(opt.road)s+='<path d="'+way(opt.road)+'" fill="none" stroke="var(--vsq)" stroke-width=".11" stroke-linecap="round" stroke-linejoin="round"/>';
  let no=0;const pop=(t,c)=>'<g class="'+c+(opt.anim?" lo":"")+'"'+(opt.anim?' style="--w:'+(.3+no++*.16).toFixed(2)+'s"':"")+">"+t+"</g>";
  for(let i=0;i<N;i++){const k=p.K[i],v=st[i],bk=r=>lt?'<circle r="'+r+'" fill="var(--vsk)"/>':"";let t="";if(lt&&k===1)continue;
    if(k===1)t=rackS(m);else if(k===2)t=bk(.4)+pop(pcS(opt.won?0:I[i]===2?2:I[i]?1:0,m),"vsp");else if(k>2)t=bk(.36)+pop(virusS(k===4,m),"vsv");
    else{if(p.T&&p.T[i])t=tabuS(m);
      if(isW(v))t+=bk(.4)+pop(wallS({m}),"vsw");else if(old.includes(i))t+=wallS({ghost:1,c:"var(--vsx)"});else if(v===2)t+=crossS;else if(sp.nxt&&sp.nxt.has(i)&&!opt.won)t+=ringS;
      else if(I[i]===3&&!m)t+='<path d="M0-.17a.17 .17 0 0 0 0 .34z" fill="var(--vsa)"/><path d="M0-.17a.17 .17 0 0 1 0 .34z" fill="var(--vsb)"/>';
      else if(I[i]&&!m)t+='<circle class="vsd" r=".085" fill="'+col(i)+'"/>';else if(lt)t+='<circle r="'+(m?.13:.1)+'" fill="'+(m&&I[i]?col(i):"var(--vsk)")+'" stroke="'+(I[i]?col(i):"var(--vsl)")+'" stroke-width=".05"/>'}
    if(opt.hin&&opt.hin.has(i))t+='<rect class="ahi" x="-.46" y="-.46" width=".92" height=".92" rx=".2" stroke-width=".05"/>';if(opt.err&&opt.err.has(i))t+='<rect class="aer" x="-.46" y="-.46" width=".92" height=".92" rx=".2" stroke-width=".06"/>';
    if(t)s+=vG(...at(i),t)}
  // Randzahlen: reached = bold green on a pale spot, as in Schiffe; too many = red. Every number stands in a group of its own, so stick() can keep it in view on the enlarged board
  if(h){if(!m)e+=["l","t","tl"].map(d=>'<rect class="eb" data-s="'+d+'" x="0" y="0" width="'+(d==="t"?W:h)+'" height="'+(d==="l"?H:h)+'"/>').join("");
    for(const row of[1,0]){const a=cntOf(p,p.S,row),b=cntOf(p,S,row);a.forEach((x,i)=>{const ok=x===b[i],t=(ok&&!m?'<circle r=".34" fill="var(--okt)"/>':"")+'<g style="font-weight:'+(ok?700:500)+'">'+bt(0,0,x,.5,ok?"var(--okn)":b[i]>x?"var(--vsa)":"var(--vst)")+"</g>";
      e+='<g class="ei" data-s="'+(row?"l":"t")+'" data-i="'+i+'" transform="translate('+bf(row?EC(p):h+i+.5)+" "+bf(row?h+i+.5:EC(p))+')">'+t+"</g>"})}}
  const o=m?.12:0;return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+[-o*u,-o*u,(W+2*o)*u,(H+2*o)*u].map(bf).join(" ")+'" class="vs'+(m?" mini":"")+'"'+(m?' width="70" height="70"':"")+'><g transform="scale('+u+')">'+s+e+(opt.x||"")+"</g></svg>"}
// Small boards by hand: # rack, P computer, V / W virus, F firewall of the solution, t no firewall possible. Returns the puzzle
function mkP(mode,rows,more){const q=[...rows.join("")],K=q.map(c=>({"#":1,P:2,V:3,W:4})[c]||0),S=q.flatMap((c,i)=>c==="F"?[i]:[]);return{mode,n:rows.length,K,S,k:S.length,...(rows.join("").includes("t")?{T:q.map(c=>c==="t"?1:0)}:{}),...more}}
// Small pictures of the types, for the list, the start screen (anim: one sign after another) and the high scores
function miniP(k){const M={classic:["..#P",".VF.","#F..","##.P"],tabu:["V.#P","tFt.","##t.","Pt.."],zwei:["V.FP","..#.","F##F","W..W"],ecke:["..#P",".VF.","#FF.","P..."],rand:["V.#","..F","#FP"]};let p,st,x="";
  if(M[k]){p=mkP(k,M[k]);st=solSt(p)}
  if(k==="umbau"){p=mkP(k,["..#P",".VF.","#F..","##.P"],{W:[6,14],mv:1});st=startSt(p);x='<path d="M2.1 3.1Q1.4 3.1 1.45 2.55m-.2 .24l.2-.26l.24 .2" fill="none" stroke="var(--vsq)" stroke-width=".11" stroke-linecap="round" stroke-linejoin="round"/>'}
  if(k==="ausbruch"){p=mkP(k,["....",".V.#","..F.","#..P"],{k:3});st=p.K.map((_,i)=>i===10?10:0)}
  if(k==="waben"){p={mode:k,n:2,K:[3,0,1,0,1,0,2],S:[3,5],k:2};st=solSt(p)}
  if(k==="leitung"){p={mode:k,n:3,K:[3,0,2,0,0,0,0,0,2],S:[4],k:1,J:[[.05,.1],[-.1,-.05],[0,.1],[.1,0],[0,.05],[-.05,-.1],[0,-.1],[.1,.05],[0,0]],E:[[0,1],[0,3],[1,4],[3,4],[4,5],[4,7],[2,5],[5,8],[7,8],[3,6]]};st=solSt(p)}
  return[p,st,x]}
function miniSVG(k,anim){if(k==="daily")k=dType(dKey());const[p,v,x]=miniP(k);return boardSVG(p,v,{m:1,u:14,anim,x})}
// ---- Tagesrätsel: one puzzle per day (the same for everyone), the game type changes every day ----
// The order is fixed and separate from GRP, so new types don't change earlier days
const DTYPES=["classic","zwei","rand","waben","tabu","ausbruch","ecke","leitung","umbau"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dType=k=>DTYPES[Math.round(new Date(k+"T12:00:00").getTime()/864e5)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString(TXT.loc,{day:"numeric",month:"long"});
function makeDaily(k){let h=1779033703;for(const ch of"vs-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;
  const m=dType(k),p=VS.gen(m,szOf(m,"mittel"),"mittel",h>>>0);if(p)p.day=k;return p}
