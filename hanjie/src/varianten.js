// ---- Game types, puzzles and drawing of the board ----
// n: name, d: short line in the list, r: rule at the top of the help
const MD={
  classic:{n:$t("Klassisch"),d:$t("Zahlen am Rand verraten das Bild"),r:""},
  daily:{n:$t("Tagesrätsel"),d:$t("Jeden Tag ein neues Bild"),r:$t("Jeden Tag ein neues Bild in Größe Mittel, die Spielvariante wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie.")},
  zwei:{n:$t("Zwei Farben"),d:$t("Jede Zahl hat ihre Farbe"),r:$t("Jede Zahl steht in der Farbe ihres Blocks. Zwischen zwei Blöcken gleicher Farbe liegt mindestens ein leeres Feld. Blöcke verschiedener Farben dürfen direkt aneinanderstoßen. Die Farbe wählst du unter dem Spielfeld.")},
  bunt:{n:$t("Bunt"),d:$t("Ein Bild aus drei oder vier Farben"),r:$t("Wie Zwei Farben, nur mit drei oder vier Farben. Blöcke gleicher Farbe sind durch mindestens ein leeres Feld getrennt, Blöcke verschiedener Farben dürfen sich berühren. Die Farbe wählst du unter dem Spielfeld.")},
  frei:{n:$t("Ungeordnet"),d:$t("Die Reihenfolge der Zahlen ist geheim"),r:$t("Die Zahlen sagen, welche Blöcke in der Reihe liegen, aber nicht, in welcher Reihenfolge. Sie sind nur der Größe nach sortiert.")},
  luecke:{n:$t("Lücken"),d:$t("Manche Zahlen sind ein Fragezeichen"),r:$t("Ein Fragezeichen steht für einen Block, dessen Länge du nicht kennst. Er ist mindestens ein Feld lang.")},
  nebel:{n:$t("Nebel"),d:$t("Fertige Reihen decken neue Zahlen auf"),r:$t("Manche Zahlen liegen im Nebel. Sobald eine Reihe fertig ist, erscheinen die Zahlen der beiden Reihen daneben. Das gilt auch für Spalten.")},
  mosaik:{n:$t("Mosaik"),d:$t("Zahlen im Bild zählen ihre Nachbarn"),r:$t("Am Rand steht nichts, die Zahlen stehen im Bild. Jede sagt, wie viele Felder im Quadrat aus drei mal drei Feldern um sie herum ausgemalt sind. Das eigene Feld zählt mit.")},
  waben:{n:$t("Waben"),d:$t("Sechsecke mit Zahlen in drei Richtungen"),r:$t("Das Bild besteht aus Sechsecken. Die Zahlen gelten für die Reihe, auf die sie zeigen: waagerecht und in zwei schrägen Richtungen.")}
};
const GRP=[[$t("Original"),["classic","daily"]],[$t("Mit Farbe"),["zwei","bunt"]],[$t("Andere Hinweise"),["frei","luecke","nebel"]],[$t("Ganz anders"),["mosaik","waben"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
const SZ={klein:{n:$t("Klein"),w:7,s:3},mittel:{n:$t("Mittel##Größe"),w:10,s:4},gross:{n:$t("Groß"),w:15,s:5},mega:{n:$t("Mega"),w:20,s:6}},SZK=["klein","mittel","gross","mega"];
const hexN=s=>3*s*(s-1)+1,szTx=(m,z)=>m==="waben"?$t("{x} Waben",{x:hexN(SZ[z].s)}):SZ[z].w+"×"+SZ[z].w,dimTx=p=>p.hex?$t("{n} Waben",{n:p.v.length}):p.w+"×"+p.h;

// ---- Puzzles ----
// Every picture in BANK has been solved line by line, without guessing. Here one is chosen and gets the rules of its type
const HEX={},hexG=s=>HEX[s]=HEX[s]||NG.hex(s),SQ={},linesOf=p=>p.hex?hexG(p.hex).L:SQ[p.w+"x"+p.h]=SQ[p.w+"x"+p.h]||NG.square(p.w,p.h);
const PAL=["sand","rot","gruen","blau","lila","rosa","orange","braun","hell","grau"],CN={sand:$t("Gelb"),rot:$t("Rot"),gruen:$t("Grün"),blau:$t("Blau"),lila:$t("Lila"),rosa:$t("Rosa"),orange:$t("Orange"),braun:$t("Braun"),hell:$t("Weiß"),grau:$t("Grau")};
const A64="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_",BK={};
// Only motifs that can be recognised while playing (Jo, 2026-12-27): drawn by hand for a small board, or chosen from BANK (AUSWAHL, src/motive-auswahl.js)
const levZ=t=>(t.match(/../g)||[]).map(q=>[A64.indexOf(q[0]),+q[1]]),levM=t=>(t.match(/.../g)||[]).map(q=>[A64.indexOf(q[0]),+q[1],+q[2]]);
function bank(k){if(BK[k])return BK[k];const[neu,alt]=AUSWAHL[k].map(t=>t?t.split("|").map(r=>r.split(",")):[]),B=new Map(alt.length?BANK[k].split("|").map(r=>{const a=r.split(",");return[a[0],a]}):[]),
  mk=(a,b,z,m)=>({id:+a[0],pal:a[1],x:+a[2],y:+a[3],bunt:+b,zwei:levZ(z),mono:levM(m),c:a[7]});
  return BK[k]=[...neu.map(a=>mk(a,a[4],a[5],a[6])),...alt.map(q=>mk(B.get(q[0]),q[1],q[2],q[3]))]}
const cellsOf=(e,n)=>{const v=[];for(const c of e.c){const q=A64.indexOf(c);v.push(q/5|0,q%5)}v.length=n;return v};
// pictures shown lately are left out, so the stock is used up before one comes again
const seenL=()=>{try{const a=JSON.parse(ls.get("hj-seen"));if(Array.isArray(a))return a}catch(e){}return[]};
function seenAdd(id){const a=seenL().filter(x=>x!==id);a.push(id);ls.set("hj-seen",JSON.stringify(a.slice(-NAMES.length)))}
function pick(L,r,avoid){if(!avoid.length)return L[Math.floor(r()*L.length)];const at=new Map(avoid.map((x,i)=>[x,i+1]));let f=L.filter(e=>!at.has(e.id));
  if(!f.length)f=L.slice().sort((a,b)=>at.get(a.id)-at.get(b.id)).slice(0,Math.ceil(L.length/4));return f[Math.floor(r()*f.length)]}
function generate(m,z,lv,r,avoid){const wa=m==="waben",s=SZ[z],B=bank(wa?"h"+s.s:String(s.w)),n=wa?hexN(s.s):s.w*s.w,l=LVK.indexOf(lv)+1;
  for(let t=0;t<30;t++){
    // which grades of the stock belong to the level: gaps and fog make a picture harder by themselves
    const g=m==="luecke"||m==="nebel"?[[1],[1,2],[2,3]][l-1]:m==="mosaik"?[1,2,3]:[l],ix=m==="frei"?2:1;
    const L=B.filter(e=>m==="bunt"?e.bunt===l:(m==="zwei"?e.zwei:e.mono).some(q=>g.includes(q[ix])));if(!L.length)return null;
    const e=pick(L,r,avoid||[]),c=cellsOf(e,n),p={mode:m,w:wa?0:s.w,h:wa?0:s.w,hex:wa?s.s:0,k:1,id:e.id,x:e.x,y:e.y};
    if(m==="bunt"){p.k=e.pal.length;p.pal=[...e.pal].map(i=>PAL[i]);p.v=c}
    else if(m==="zwei"){const q=e.zwei.filter(q=>q[1]===l),b=q[Math.floor(r()*q.length)][0],cn=[0,0,0,0,0];c.forEach(x=>cn[x]++);
      p.k=2;p.v=c.map(x=>x?(b>>(x-1)&1?1:2):0);p.pal=[1,0].map(o=>{let j=-1;for(let i=0;i<e.pal.length;i++)if((b>>i&1)===o&&(j<0||cn[i+1]>cn[j+1]))j=i;return PAL[e.pal[j]]})}
    else{const q=e.mono.filter(q=>g.includes(q[ix])),b=q[Math.floor(r()*q.length)][0];p.v=c.map(x=>x&&b>>(x-1)&1?1:0)}
    if(m==="mosaik"){const o=NG.mosaic(p.v,p.w,p.h,[.72,.56,.4][l-1],r);if(!o)continue;p.mos=o.cl;return p}
    const q=NG.make(linesOf(p),p.v,p.k,m==="frei"?{free:true}:{});if(m==="frei")p.free=true;
    if(m==="luecke")NG.gaps(q,[.15,.3,.5][l-1],r);
    if(m==="nebel"){NG.fog(q,p.w,p.h,r);const more=[.35,.15,0][l-1];p.seen=q.L.map((_,i)=>i).filter(i=>q.vis.includes(i)||r()<more)}
    p.cl=q.cl;return p}
  return null}

// ---- Tagesrätsel ----
const DTYPES=["classic","bunt","mosaik","frei","zwei","waben","luecke","nebel"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dNum=k=>Math.round(new Date(k+"T12:00:00").getTime()/864e5),dType=k=>DTYPES[dNum(k)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString(TXT.loc,{day:"numeric",month:"long"});
function makeDaily(k){let h=1779033703;for(const ch of"hj-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;const p=generate(dType(k),"mittel","mittel",NG.rng(h>>>0),[]);if(p)p.day=k;return p}

// ---- Drawing ----
// st: -1 open, 0 cross, 1.. colour
const SR=(x,y,w,h,f,e)=>'<rect x="'+x.toFixed(2)+'" y="'+y.toFixed(2)+'" width="'+w.toFixed(2)+'" height="'+h.toFixed(2)+'" fill="'+f+'"'+(e||"")+"/>",ST=(x,y,s,t,f,e)=>'<text x="'+x.toFixed(1)+'" y="'+(y+s*.35).toFixed(1)+'" font-size="'+s.toFixed(1)+'" fill="'+f+'"'+(e||"")+">"+t+"</text>";
const colr=(p,c)=>p.pal?"var(--c-"+p.pal[c-1]+")":"var(--nf)",ctx=(p,c)=>({braun:"var(--c-xb)",rot:"#fff",grau:"var(--c-xg)"})[p.pal[c-1]]||"#1b1c1e";
const cross=(a,b,r,w,e)=>'<path class="nx'+(e||"")+'" d="M'+(a-r).toFixed(1)+" "+(b-r).toFixed(1)+"l"+(2*r).toFixed(1)+" "+(2*r).toFixed(1)+"m0 "+(-2*r).toFixed(1)+"l"+(-2*r).toFixed(1)+" "+(2*r).toFixed(1)+'" stroke-width="'+w.toFixed(1)+'"/>';
const hexP=(x,y,r)=>"M"+[0,1,2,3,4,5].map(k=>(x+r*Math.sin(k*Math.PI/3)).toFixed(1)+" "+(y+r*Math.cos(k*Math.PI/3)).toFixed(1)).join("L")+"Z";
// a line fits its numbers as it stands (open cells count as empty)
const lineOK=(p,st,i)=>!!NG.line(linesOf(p)[i].map(c=>st[c]>0?1<<st[c]:1),p.cl[i],p.free);
const shown=p=>p.scl=p.scl||(p.free?p.cl.map(c=>c.slice().sort((a,b)=>b[0]-a[0])):p.cl);
// sizes of the board in a box of W x H: C cell, gw/gh room for the numbers, fs font size; X/Y give the corner of a cell
function layout(p,W,H,max){
  if(p.hex){const S=p.hex,D=linesOf(p),g=hexG(S),a=Math.sqrt(3),P=(q,t)=>[(q+t/2)*a,t*1.5],bx=[1e9,1e9,-1e9,-1e9],see=(x,y,q)=>{bx[0]=Math.min(bx[0],x-q);bx[1]=Math.min(bx[1],y-q);bx[2]=Math.max(bx[2],x+q);bx[3]=Math.max(bx[3],y+q)},T=[],fs=.84,cs=shown(p);
    g.C.forEach(([q,t])=>{const o=P(q,t);see(o[0],o[1],1)});
    // rows start at the left, "\" ends at the lower right, "/" starts at the upper right
    D.forEach((l,i)=>{const d=[[1,0],[.5,.8660254],[-.5,.8660254]][i/(2*S-1)|0],D1=(i/(2*S-1)|0),end=D1===1,b=P(...g.C[l[end?l.length-1:0]]),k=end?1:-1,c=cs[i];
      (c.length?(end?c:c.slice().reverse()):[["0",1]]).forEach((q,j)=>{const t=(a/2+fs*.6+j*fs*(D1?1.04:q[0]>9?1.2:.86))*k,x=b[0]+d[0]*t,y=b[1]+d[1]*t;see(x,y,fs*.45);T.push([x,y,q[0]||"?",i])})});
    const r=Math.min(W/(bx[2]-bx[0]),H/(bx[3]-bx[1]),(max||64)/a),X=x=>(x-bx[0])*r,Y=y=>(y-bx[1])*r;
    return{C:a*r,r,w:(bx[2]-bx[0])*r,h:(bx[3]-bx[1])*r,fs:fs*r,T:T.map(t=>[X(t[0]),Y(t[1]),t[2],t[3]]),at:g.C.map(([q,t])=>{const o=P(q,t);return[X(o[0]),Y(o[1])]})}}
  const w=p.w,h=p.h,cs=p.mos?[]:shown(p),row=cs.slice(0,h),col=cs.slice(h),mx=Math.max(1,...col.map(c=>c.length));let C=max||64,fs=0,cw=0,ch=0,gw=0,gh=0;
  for(;C>7;C-=.1){fs=p.mos?0:Math.min(21,Math.max(10.5,C*.52));cw=p.pal?fs*1.28:0;ch=p.pal?fs*1.28+1.5:fs*1.16;gw=p.mos?0:Math.max(...row.map(c=>c.reduce((a,b)=>a+(p.pal?cw+1.5:(b[0]>9?2:1)*fs*.62+fs*.5),0)),fs)+4;gh=p.mos?0:mx*ch+5;if(gw+C*w<=W&&gh+C*h<=H)break}
  const at=[];for(let i=0;i<w*h;i++)at.push([gw+(i%w+.5)*C,gh+((i/w|0)+.5)*C]);return{C,fs,cw,ch,gw,gh,w:gw+C*w,h:gh+C*h,at}}
// The numbers of a square board. z (enlarged board): k scale, x/y shift, f size of the numbers, r right edge of the row numbers, b lower edge of the column numbers, only: r rows, c columns
function numSVG(p,L,ok,z){z=z||{k:1,x:0,y:0,f:1,r:L.gw,b:L.gh};const C=L.C*z.k,fs=L.fs*z.f,cw=L.cw*z.f,ch=L.ch*z.f,Z0=["",0];let s="";
  const num=(a,b,q,d)=>{const t=q[0]||(q[0]===0?"?":"0");if(p.pal&&q[1])s+="<g"+(d?' opacity=".3"':"")+">"+SR(a-cw/2,b-cw/2,cw,cw,colr(p,q[1]),' rx="3.5"')+ST(a,b,fs*.92,t,ctx(p,q[1]))+"</g>";else s+=ST(a,b,t>9?Math.min(fs,C*.74):fs,t,d?"var(--nd)":q[0]===0?"var(--nw)":"var(--nn)")};
  shown(p).forEach((c,i)=>{const R=i<p.h;if(z.only&&z.only!==(R?"r":"c"))return;const m=R?z.y+(L.gh+(i+.5)*L.C)*z.k:z.x+(L.gw+(i-p.h+.5)*L.C)*z.k;
    if(p.seen&&!p.seen.includes(i)){const w=Math.min((R?L.gw:L.gh)*z.f-4,L.C*1.5*z.f),q=C*.6,e=' rx="'+(Math.min(w,q)/2).toFixed(1)+'"';s+=R?SR(z.r-w-3,m-q/2,w,q,"var(--nfog)",e):SR(m-q/2,z.b-w-3,q,w,"var(--nfog)",e);return}
    if(R){let x=z.r-4;for(const q of(c.length?c.slice().reverse():[Z0])){const w=p.pal&&q[1]?cw:(q[0]>9?2:1)*fs*.62;num(x-w/2,m,q,ok[i]);x-=w+(p.pal?1.5:fs*.5)}}
    else(c.length?c:[Z0]).forEach((q,j,A)=>num(m,z.b-4-ch/2-(A.length-1-j)*ch,q,ok[i]))});return s}
// o: err/hin sets of cells, demo (no crosses, numbers never pale), anim, seen lines, run: cells of the swipe with [cell of the counter, number]
function boardSVG(p,st,o){o=o||{};const L=o.L,{C,fs}=L,n=p.v.length,pc=o.anim?i=>' class="pop" style="animation-delay:'+(350+i*1500/n|0)+'ms"':()=>"";let s="",mk="";
  const mark=(i,c)=>p.hex?'<path class="'+c+'" d="'+hexP(L.at[i][0],L.at[i][1],L.r*.86)+'"/>':'<rect class="'+c+'" x="'+(L.at[i][0]-C/2+1).toFixed(1)+'" y="'+(L.at[i][1]-C/2+1).toFixed(1)+'" width="'+(C-2).toFixed(1)+'" height="'+(C-2).toFixed(1)+'" rx="'+(C*.12).toFixed(1)+'"/>';
  if(!p.hex)s+=SR(L.gw,L.gh,C*p.w,C*p.h,"var(--ne)");
  // the line under the finger, as far as its numbers
  if(o.run)for(const i of o.run.ln)if(!p.hex&&!p.mos)s+=i<p.h?SR(0,L.gh+i*C,L.w,C,"var(--nb)"):SR(L.gw+(i-p.h)*C,0,C,L.h,"var(--nb)");
  for(let i=0;i<n;i++){const[a,b]=L.at[i],v=st[i];
    if(p.hex)s+='<path d="'+hexP(a,b,L.r)+'" fill="var(--ne)" stroke="var(--nh)"/>'+(o.run&&linesOf(p)[o.run.ln[0]].includes(i)?'<path d="'+hexP(a,b,L.r)+'" fill="var(--nb)"/>':"");
    if(v>0)s+=p.hex?"<g"+pc(i)+'><path d="'+hexP(a,b,L.r*.86)+'" fill="'+colr(p,v)+'" stroke="'+colr(p,v)+'" stroke-width="2" stroke-linejoin="round"/></g>':SR(a-C*.44,b-C*.44,C*.88,C*.88,colr(p,v),' rx="'+(C*.12).toFixed(1)+'"'+pc(i));
    else if(v===0&&!o.demo){const q=p.mos&&p.mos[i]!=null;s+=cross(a+(q?C*.32:0),b-(q?C*.3:0),(p.hex?L.r*.22:C*(q?.08:.13)),Math.max(1.2,C*.05))}
    if(p.mos&&p.mos[i]!=null){let k=0,q=0;for(let y=-1;y<2;y++)for(let x=-1;x<2;x++){const X=i%p.w+x,Y=(i/p.w|0)+y;if(X>=0&&Y>=0&&X<p.w&&Y<p.h){const z=st[Y*p.w+X];k+=z>0;q+=z<0}}
      s+=ST(a,b,C*.5,p.mos[i],k>p.mos[i]?"var("+(v>0?"--nft":"--rt")+")":v>0?"var(--nft)":k===p.mos[i]&&!q&&!o.demo?"var(--nd)":"var(--nn)",k>p.mos[i]?' text-decoration="underline"':"")}
    if(o.err&&o.err.has(i))mk+=mark(i,"ner");if(o.hin&&o.hin.has(i))mk+=mark(i,"nhi")}
  if(!p.hex)for(let k=0;k<2;k++){const g=(i,m)=>(i%5===0||i===m)==k,W=k?1.6:1,f=' stroke="var('+(k?"--nh":"--nl")+')" stroke-width="'+W+'"/>',X=L.gw,Y=L.gh;
    for(let x=0;x<=p.w;x++)if(g(x,p.w))s+='<path d="M'+(X+x*C).toFixed(1)+" "+Y.toFixed(1)+"v"+(C*p.h).toFixed(1)+'"'+f;for(let y=0;y<=p.h;y++)if(g(y,p.h))s+='<path d="M'+X.toFixed(1)+" "+(Y+y*C).toFixed(1)+"h"+(C*p.w).toFixed(1)+'"'+f}
  if(!p.mos){const ok=L.ok=linesOf(p).map((_,i)=>!o.demo&&lineOK(p,st,i));
    if(p.hex)for(const[x,y,t,i]of L.T)s+=ST(x,y,fs,t,ok[i]?"var(--nd)":"var(--nn)");
    else s+='<g class="num">'+numSVG(p,L,ok)+"</g>"}
  s+=mk;if(o.run&&o.run.n>1){const[a,b]=L.at[o.run.c],up=b>46?-1:1,y=b+up*(C/2+20);s+=SR(a-17,y-14,34,28,"var(--nw)",' rx="10"')+ST(a,y,17,o.run.n,"var(--nwx)")}
  return'<svg class="nb0" width="'+L.w.toFixed(1)+'" height="'+L.h.toFixed(1)+'" viewBox="0 0 '+L.w.toFixed(1)+" "+L.h.toFixed(1)+'">'+s+"</svg>"}
// The picture: one of twelve on its sheet, laid exactly over the cells; every picture has a margin of one twentieth around the 20 x 20 units
const SHEET=id=>"bilder/"+String(id/12|0).padStart(2,"0")+".webp";
const preload=id=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=SHEET(id)});
// the solved picture as flat cells on 20 x 20 (honeycomb) or w x w units
function flat(p){const G=p.hex?20:p.w;let s="";if(p.hex){const k=19.4/(2*p.hex-1);hexG(p.hex).C.forEach(([q,r],i)=>{if(p.v[i])s+='<path d="'+"M"+[0,1,2,3,4,5].map(j=>(10+(q+r/2)*k+k*.54*Math.sin(j*Math.PI/3)).toFixed(2)+" "+(10+r*.866*k+k*.54*Math.cos(j*Math.PI/3)).toFixed(2)).join("L")+'Z" fill="var(--nf)"/>'})}
  else p.v.forEach((v,i)=>{if(v)s+=SR(i%G+.04,(i/G|0)+.04,.92,.92,colr(p,v),' rx=".12"')});return'<svg viewBox="0 0 '+G+" "+G+'">'+s+"</svg>"}
// The names of the pictures lie in motive-1.js; einbauen.py of the texts knows them (DATA)
const nameOf=i=>TXT.t(NAMES[i]);
const wonHTML=(p,w)=>'<div class="nwn"><div class="npc" role="img" aria-label="'+nameOf(p.id)+'" style="width:'+w+"px;height:"+w+'px">'+flat(p)+"</div><b>"+nameOf(p.id)+"</b></div>";

// ---- The finished picture as a fine mosaic (Jo, 2026-12-24): every cell breaks up into many small stones that take on the colours of the picture ----
const MZ_END=2500,MZN={5:8,7:6,10:4,15:4,20:4};
// Average colour of the picture around x, y (0 to 1, half side h): [r, g, b, opacity]
function mzPixels(img,id){const S=img.naturalWidth/4,c=document.createElement("canvas");c.width=c.height=S;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(img,id%4*S,(id%12/4|0)*S,S,S,0,0,S,S);const d=x.getImageData(0,0,S,S).data;
  return(a,b,h)=>{const X=t=>Math.round((t*20+1)/22*S),x0=Math.max(0,X(a-h)),x1=Math.min(S,X(a+h)),y0=Math.max(0,X(b-h)),y1=Math.min(S,X(b+h)),q=[0,0,0,0];let n=0;
    for(let v=y0;v<y1;v++)for(let u=x0;u<x1;u++){const i=(v*S+u)*4,o=d[i+3];q[0]+=d[i]*o;q[1]+=d[i+1]*o;q[2]+=d[i+2]*o;q[3]+=o;n++}
    return q[3]?[q[0]/q[3],q[1]/q[3],q[2]/q[3],q[3]/n/255]:[0,0,0,0]}}
// Stones: x, y centre (0 to 1 = board), c colour in the end or null, f colour of the cell before or null, t start in ms; s = side of a stone. small: fewer stones, for the result window
function mosaic(p,img,small){const at=mzPixels(img,p.id),css=getComputedStyle(document.documentElement),T=[],ctx=document.createElement("canvas").getContext("2d"),
    rgb=v=>{ctx.fillStyle=css.getPropertyValue(/--[\w-]+/.exec(colr(p,v))[0]).trim();const n=parseInt(ctx.fillStyle.slice(1),16);return[n>>16,n>>8&255,n&255]},C=[null,...(p.pal||[0]).map((_,i)=>rgb(i+1))],
    ox=p.hex?0:p.x/p.w,oy=p.hex?0:p.y/p.h,G=p.hex?20:p.w,N=p.hex?small?36:56:G*(small?Math.max(1,Math.round(40/G)):MZN[G]||4),s=1/N,k=p.hex?19.4/(2*p.hex-1):0,H=p.hex?hexG(p.hex).C.map(([q,r])=>[(10+(q+r/2)*k)/20,(10+r*.866*k)/20]):null,
    add=(x,y,cell,cx,cy)=>{const q=at(x-ox,y-oy,s/2),f=cell>=0&&p.v[cell]?C[p.v[cell]]:null,c=q[3]>=.5?q:null;if(c||f)T.push({x,y,c,f,w:mzWait(cx,cy),t:mzWait(cx,cy)+Math.random()*(f?110:260)+(f?0:170),a:Math.random()*6.283})};
  if(p.hex)for(let j=-3,h=s*.8660254;j*h<1.06;j++)for(let i=-3;i<N+3;i++){const x=(i+.5+(j&1)/2)*s,y=(j+.5)*h;let b=-1,m=(k/20*.6)**2;H.forEach((o,n)=>{const e=(o[0]-x)**2+(o[1]-y)**2;if(e<m){m=e;b=n}});add(x,y,b,b<0?x:H[b][0],b<0?y:H[b][1])}
  else{const n=N/G,M=Math.ceil(N*.06);for(let j=-M;j<N+M;j++)for(let i=-M;i<N+M;i++){const u=Math.floor(i/n),v=Math.floor(j/n);add((i+.5)*s,(j+.5)*s,u>=0&&v>=0&&u<G&&v<G?v*G+u:-1,(u+.5)/G,(v+.5)/G)}}
  // the cells stay whole until their stones leave
  const F=p.v.map((v,i)=>{const[x,y]=p.hex?H[i]:[(i%G+.5)/G,((i/G|0)+.5)/G];return v?{x,y,f:C[v],w:mzWait(x,y)}:null}).filter(Boolean);
  return{T,F,R:p.hex?k/20*.468:.46/G,s,hex:!!p.hex}}
const mzWait=(x,y)=>500+Math.hypot(x-.5,y-.5)*1500;
const mzStone=(x,hex,a,b,r,c)=>{x.beginPath();if(hex)for(let k=0;k<6;k++)x.lineTo(a+r*1.1547*Math.sin(k*Math.PI/3),b+r*1.1547*Math.cos(k*Math.PI/3));else if(x.roundRect)x.roundRect(a-r,b-r,2*r,2*r,r*(c||.44));else x.rect(a-r,b-r,2*r,2*r);x.fill()};
const mzCol=(c,l)=>"rgb("+c.slice(0,3).map(v=>Math.round(v+(255-v)*(l||0))).join()+")";
// Draws the mosaic at the time t onto a canvas that is 1.2 boards wide. Stones that have arrived go onto the layer M.L once, so each frame only draws those on their way
function mzDraw(cv,M,t){const x=cv.getContext("2d"),W=cv.width,u=W/1.2,o=.1*u,z=M.s*u;if(!M.L||M.L.width!==W){M.L=document.createElement("canvas");M.L.width=M.L.height=W;M.T.forEach(q=>q.d=false)}
  const l=M.L.getContext("2d"),mv=[];x.clearRect(0,0,W,W);
  for(const q of M.F)if(t<=q.w){x.fillStyle=mzCol(q.f);mzStone(x,M.hex,o+q.x*u,o+q.y*u,M.R*u,.26)}
  for(const q of M.T){if(q.d)continue;const e=(t-q.t)/650,X=o+q.x*u,Y=o+q.y*u;
    if(e>=1){q.d=true;if(q.c){l.fillStyle=mzCol(q.c);mzStone(l,M.hex,X,Y,z*.45)}}
    else if(e<=0){if(q.f&&t>q.w){x.fillStyle=mzCol(q.f);if(M.hex)mzStone(x,true,X,Y,z*.52);else x.fillRect(X-z/2-.3,Y-z/2-.3,z+.6,z+.6)}}
    else mv.push(q,e,X,Y)}
  x.drawImage(M.L,0,0);
  for(let i=0;i<mv.length;i+=4){const q=mv[i],e=mv[i+1],b=Math.sin(e*Math.PI),g=Math.min(1,Math.max(0,(e-.15)/.55)),n=q.f&&q.c?q.f.map((v,j)=>v+(q.c[j]-v)*g):q.c||q.f,
      r=z*(q.f&&q.c?.5-.05*e-.13*b:q.c?.45*(1-(1-e)**3*Math.cos(e*5)):.5*(1-e)),a=b*(z*.9+u*.012);x.fillStyle=mzCol(n,b*.22);mzStone(x,M.hex,mv[i+2]+Math.cos(q.a)*a,mv[i+3]+Math.sin(q.a)*a,Math.max(0,r))}
  return t>=MZ_END}
// Small still picture for the result window
function mzThumb(p,img){try{const c=document.createElement("canvas");c.width=c.height=302;mzDraw(c,mosaic(p,img,true),1e6);return'<img class="mzt" alt="" src="'+c.toDataURL()+'">'}catch(e){return""}}

// ---- Examples: start screen, list, help ----
const HZ="0101011111111110111000100",EXV={zwei:["0111011211121110020000200",["rot","hell"]],bunt:["0101011211012100030003330",["rosa","sand","gruen"]],waben:["0101111110111111010"]};
function exOf(m){if(m==="daily")m=dType(dKey());const e=EXV[m]||[HZ],v=[...e[0]].map(Number),p={mode:m,w:m==="waben"?0:5,h:m==="waben"?0:5,hex:m==="waben"?3:0,k:e[1]?e[1].length:1,pal:e[1],v};
  const q=NG.make(linesOf(p),v,p.k);p.cl=q.cl;if(m==="frei")p.free=true;if(m==="luecke")[[0,1],[1,0],[6,0],[8,0]].forEach(([i,j])=>{if(p.cl[i][j])p.cl[i][j]=[0,1]});if(m==="nebel")p.seen=[1,2,5,6,7,9];
  if(m==="mosaik")p.mos=NG.mosaic(v,5,5,.5,NG.rng(3)).cl;return p}
const exSVG=(m,W,o)=>{const p=exOf(m);return boardSVG(p,p.v,{demo:1,L:layout(p,W,W),...o})};
// little pictures of the list: only the idea of the type
const g5=(a,pal,c)=>{c=c||10;let s="";const n=Math.sqrt(a.length);[...a].forEach((v,i)=>s+=SR(i%n*c+.5,(i/n|0)*c+.5,c-1,c-1,v==="0"?"var(--ne)":pal?"var(--c-"+pal[+v-1]+")":"var(--nf)",' rx="1.5"'+(v==="0"?' stroke="var(--nl)" stroke-width=".8"':"")));return s};
// Calendar sheet with today's date on the picture of the daily puzzle: the same block in every game, same size and corner.
// s: the finished picture, k: the part of its width that counts as the picture (Wordle has a wider margin)
const calTag=(s,k=1)=>{const[x,y,w,h]=/viewBox="([^"]+)"/.exec(s)[1].split(" ").map(Number),S=Math.max(w,h)*k,f=v=>v.toFixed(3);
  return s.replace(/<\/svg>$/,'<g transform="translate('+f(x+w/2+S*.09)+" "+f(y+h/2-S*.49)+") scale("+f(S*.4/22)+')"><rect width="22" height="22" rx="4" style="fill:#f4f1ea;stroke:#1b1c1e;stroke-width:1"/><path d="M.5 7V4A3.5 3.5 0 0 1 4 .5h14A3.5 3.5 0 0 1 21.5 4v3z" style="fill:#c9b17a;stroke:none"/><text x="11" y="18.5" style="font:700 11px Geist,sans-serif;text-anchor:middle;dominant-baseline:auto;letter-spacing:0;fill:#1b1c1e;stroke:none">'+new Date().getDate()+"</text></g></svg>")};
function mini(k){const sv=(b,s)=>'<svg class="nm" viewBox="0 0 '+b+" "+b+'">'+s+"</svg>",row=(y,q)=>[...q].map((v,x)=>SR(x*10+.5,y,9,9,v==="1"?"var(--nf)":"var(--ne)",' rx="1.5"'+(v==="1"?"":' stroke="var(--nl)" stroke-width=".8"'))).join("");
  if(k==="classic")return sv(50,g5(HZ));if(EXV[k]&&k!=="waben")return sv(50,g5(...EXV[k]));
  if(k==="daily")return calTag(sv(50,g5(HZ)));
  if(k==="frei")return sv(50,ST(14,11,17,1,"var(--nn)")+ST(36,11,17,3,"var(--nn)")+'<path d="M9 25h32M13 21l-4 4 4 4M37 21l4 4-4 4" stroke="var(--nw)" stroke-width="2.200" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'+row(37,"11101"));
  if(k==="luecke")return sv(50,ST(14,13,19,2,"var(--nn)")+ST(36,13,19,"?","var(--nw)")+row(33,"11011"));
  if(k==="nebel")return sv(50,g5(HZ)+'<path d="M17 51a9.500 9.500 0 0 1-1-19 12 12 0 0 1 22-5 10.500 10.500 0 0 1 11 24z" fill="var(--nfg)" stroke="var(--ne)" stroke-width="1.500"/>');
  if(k==="mosaik")return sv(51,g5("110011100",0,17)+ST(25.5,25.5,15,5,"var(--nft)"));
  const r=10.2,A=r*1.732;return sv(52,[[0,0,1],[1,0,1],[-1,0,1],[.5,-1,0],[-.5,-1,1],[.5,1,1],[-.5,1,0]].map(([x,y,v])=>'<path d="'+hexP(26+x*A,26+y*r*1.5,r-.9)+'" fill="var('+(v?"--nf":"--ne")+')" stroke="var('+(v?"--nf":"--nl")+')"/>').join(""))}
