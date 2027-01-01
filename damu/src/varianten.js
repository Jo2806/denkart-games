// ---- Game types and drawing of the board ----
// n: name, d: short line in the list, r: rule at the top of the help
const MD={
  classic:{n:$t("Klassisch"),d:$t("Steine stapeln, der Regen füllt jede Mulde"),r:""},
  daily:{n:$t("Tagesrätsel"),d:$t("Jeden Tag ein neues Rätsel"),r:$t("Jeden Tag ein neues Rätsel in Größe Mittel, die Spielvariante wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie.")},
  verdeckt:{n:$t("Verdeckte Zahlen"),d:$t("Einige Zahlen am Rand fehlen"),r:$t("Ein Fragezeichen verrät seine Zahl nicht. Die übrigen Zahlen reichen für genau eine Lösung.")},
  summe:{n:$t("Eine Summe"),d:$t("Eine Zahl für Steine und Wasser zusammen"),r:$t("Jede Reihe hat nur eine Zahl. Sie zählt Steine und Wasser zusammen. Die Zahlen unten gelten wie immer nur für das Wasser.")},
  boote:{n:$t("Boote"),d:$t("Ein Boot schwimmt immer ganz oben auf dem Wasser"),r:$t("In manchen Spalten schwimmt ein Boot statt einer Zahl. Das Feld mit dem Boot steht unter Wasser, das Feld darüber nicht mehr.")},
  nachbarn:{n:$t("Ungleiche Nachbarn"),s:$t("Nachbarn"),d:$t("Stapel nebeneinander sind nie gleich hoch"),r:$t("Zwei Stapel nebeneinander sind nie gleich hoch. Auch zwei leere Spalten nebeneinander gibt es nicht.")},
  fels:{n:$t("Felsboden"),d:$t("Der Boden ist uneben, Fels zählt nicht mit"),r:$t("Der graue Fels ist schon da und lässt sich nicht verändern. Er hält das Wasser wie ein Stein, zählt bei den Zahlen aber nicht mit.")},
  mauer:{n:$t("Staumauern"),d:$t("Links und rechts halten Mauern das Wasser"),r:$t("Links und rechts steht eine Mauer. Bis zu ihrer Höhe läuft dort kein Wasser hinaus, erst darüber.")},
  abfluss:{n:$t("Abfluss"),d:$t("Ohne Stein darauf läuft der ganze See leer"),r:$t("Im Boden ist ein Abfluss. Solange kein Stein darauf liegt, bleibt seine Mulde leer. Ein Stein verschließt ihn. Ob er offen bleibt, musst du herausfinden.")},
  trocken:{n:$t("Trockenzeit"),d:$t("Jeder See steht eine Reihe tiefer"),r:$t("Jeder See steht genau eine Reihe tiefer als sein Rand. Eine gestrichelte Linie zeigt, wie hoch das Wasser vorher stand. Eine Mulde, die nur ein Feld tief ist, bleibt trocken.")}};
// Order in the list and in the high scores: similar types together, from classic to exotic. [heading, types]
const GRP=[[$t("Original"),["classic","daily"]],[$t("Andere Zahlen"),["verdeckt","summe"]],[$t("Neue Hinweise"),["boote","nachbarn"]],[$t("Anderes Gelände"),["fels","mauer"]],[$t("Anderes Wasser"),["abfluss","trocken"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
const SZ={klein:{n:$t("Klein"),w:6},mittel:{n:$t("Mittel##Größe"),w:8},gross:{n:$t("Groß"),w:10},mega:{n:$t("Mega"),w:12}},SZK=["klein","mittel","gross","mega"];
const szN=(m,z)=>SZ[z].w,szTx=(m,z)=>SZ[z].w+"×"+SZ[z].w,dimTx=p=>p.n+"×"+p.h;
// ---- State ----
// One value per cell, top row first: null open, 0 no stone here (cross), 1 stone, 2 water (a note). Stones always stand on the ground.
// Columns i count from the left, rows k from the ground; the height of a stack includes the rock below it
const st0=p=>Array(p.N).fill(null),cellOf=(p,i,k)=>(p.h-1-k)*p.n+i,colOf=(p,c)=>c%p.n,rowOf=(p,c)=>p.h-1-(c/p.n|0);
const hgt=(p,s)=>p.base.map((b,i)=>{let k=b;while(k<p.h&&s[cellOf(p,i,k)]===1)k++;return k});
function setH(p,s,i,h){for(let k=p.base[i];k<p.h;k++){const c=cellOf(p,i,k);if(k<h)s[c]=1;else if(s[c]===1)s[c]=null}}
// A cross counts for all cells above too, and above surely wet cells there is no stone either
function cross(p,s,i,k){k=Math.max(k,p.base[i]);setH(p,s,i,Math.min(k,hgt(p,s)[i]));for(let j=k;j<p.h;j++){const c=cellOf(p,i,j);if(s[c]!==2||j===k)s[c]=0}}
function wet(p,s,i,k){if(k<p.base[i])return;setH(p,s,i,Math.min(k,hgt(p,s)[i]));s[cellOf(p,i,k)]=2;for(let j=k+1;j<p.h;j++){const c=cellOf(p,i,j);if(s[c]==null)s[c]=0}}
// The numbers at the edge and how they stand: w side (l, r, b), i row or column, v number, hid, ok reached, ov too much
function edges(p,s){const a=hgt(p,s),V=DA.level(p,a),E=[];for(let k=p.h-1;k>=0;k--){let c=0,w=0;for(let i=0;i<p.n;i++){if(a[i]>k&&p.base[i]<=k)c++;if(a[i]<=k&&V[i]>k)w++}
    if(p.su)E.push({w:"l",i:k,v:p.su[k],ok:c+w===p.su[k],ov:c>p.su[k]});
    else{const S=p.S0[k],W=p.W0[k];E.push({w:"l",i:k,v:S,hid:p.st[k]==null,ok:c===S,ov:c>S},{w:"r",i:k,v:W,hid:p.wa[k]==null,ok:w===W&&(w===0||p.st[k]==null||c===S),ov:w>W&&p.st[k]!=null&&c===S})}}
  for(let i=0;i<p.n;i++)if(p.co[i]!=null)E.push({w:"b",i,v:p.co[i],ok:V[i]-a[i]===p.co[i]&&(p.co[i]>0||a[i]>p.base[i]||s[cellOf(p,i,Math.min(p.h-1,a[i]))]===0)});return E}
// ---- Drawing ----
// Everything in units of a cell. Margins: ox left, rx right, oy above, by below; wd thickness of the dams
const wf=x=>(+x).toFixed(3),TX=(x,y,t,s,c,e)=>'<text x="'+wf(x)+'" y="'+wf(y+s*.355)+'" font-size="'+wf(s)+'" fill="'+c+'" '+(e||"")+">"+t+"</text>";
function geo(p,bare,mini){const wd=p.mode==="mauer"?mini?.5:.3:0,ox=(bare?0:.9)+wd,rx=(bare?0:p.su?.15:.9)+wd,oy=bare?0:.72,by=bare?mini?.16:.2:.98;return{ox,rx,oy,by,wd,W:p.n+ox+rx,H:p.h+oy+by}}
const dimOf=p=>{const g=p.g0||(p.g0=geo(p));return[g.W,g.H]};
const cellXY=(p,c,g)=>{g=g||p.g0||(p.g0=geo(p));return[g.ox+c%p.n,g.oy+(c/p.n|0)]};
const edgeOf=(p,e)=>{const g=p.g0||(p.g0=geo(p));return e.w==="b"?[g.ox+e.i+.5,g.oy+p.h+.58]:[e.w==="l"?.43:g.W-.43,g.oy+p.h-.5-e.i]};
const wave=(x,y,w,c,sw)=>{const n=Math.round(w*2)||1,q=w/n;let d="M"+wf(x)+" "+wf(y)+"q"+wf(q/2)+" -.11 "+wf(q)+" 0";for(let i=1;i<n;i++)d+="t"+wf(q)+" 0";return'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+sw+'" stroke-linecap="round"/>'};
// A dressed stone with the left upper corner x, y; no two neighbours look the same
const SV=["M.2 .3Q.24 .2 .36 .2H.56","M.2 .5V.34Q.2 .2 .34 .2","M.3 .2H.66M.62 .78H.74","M.2 .28Q.22 .2 .32 .2H.46M.78 .62V.72"];
function stone(x,y,o={}){const m=o.mini,g=m?.06:.045;return'<rect x="'+wf(x+g)+'" y="'+wf(y+g)+'" width="'+wf(1-2*g)+'" height="'+wf(1-2*g)+'" rx="'+(m?.14:.12)+'" fill="var(--c-df)" stroke="var(--c-ds)" stroke-width="'+(m?.1:.055)+'"/>'+(m?"":'<path d="'+SV[(o.v||0)%4]+'" transform="translate('+wf(x)+" "+wf(y)+')" fill="none" stroke="var(--c-db)" stroke-width=".045" stroke-linecap="round" opacity=".65"/>')}
function rock(x,y,m,up){return'<rect x="'+wf(x)+'" y="'+wf(y+(up?.06:0))+'" width="1.004" height="'+(up?.944:1.004)+'" fill="var(--dm-r)"/>'+(m?"":'<path d="M'+wf(x+.1)+" "+wf(y+.42)+"l.28-.24M"+wf(x+.12)+" "+wf(y+.86)+"l.72-.66M"+wf(x+.6)+" "+wf(y+.88)+'l.28-.25" stroke="var(--dm-rl)" stroke-width=".035" stroke-linecap="round" opacity=".6"/>')+(up?'<path d="M'+wf(x)+" "+wf(y+.06)+'h1" stroke="var(--dm-rl)" stroke-width="'+(m?.1:.07)+'"/>':"")}
const X_=(x,y,k=1,c)=>'<path d="M'+wf(x-.1*k)+" "+wf(y-.1*k)+"l"+wf(.2*k)+" "+wf(.2*k)+"m0-"+wf(.2*k)+"l-"+wf(.2*k)+" "+wf(.2*k)+'" stroke="'+(c||"var(--dm-x)")+'" stroke-width=".05" stroke-linecap="round" fill="none"/>';
const drop=(x,y,k=1)=>'<path transform="translate('+wf(x)+" "+wf(y)+") scale("+k+')" d="M0-.24C.1-.1 .17 0 .17 .08A.17 .17 0 0 1-.17 .08C-.17 0-.1-.1 0-.24Z" fill="none" stroke="var(--c-dw)" stroke-width="'+wf(.055/Math.sqrt(k))+'" stroke-linejoin="round"/>';
const boat=(x,y,m)=>'<g transform="translate('+wf(x+.5)+" "+wf(y+.12)+')"><path d="M-.36 0H.36L.24 .24H-.24Z" fill="var(--c-dt)" stroke="var(--c-dt)" stroke-width=".05" stroke-linejoin="round"/><path d="M0-.04V-.66M.05-.62L.32-.13H.05ZM-.05-.5L-.25-.13H-.05Z" fill="'+(m?"var(--c-dt)":"none")+'" stroke="var(--c-dt)" stroke-width="'+(m?.08:.05)+'" stroke-linejoin="round" stroke-linecap="round"/></g>';
function sun(x,y,k){let d="";for(let i=0;i<8;i++){const a=i*Math.PI/4,C=Math.cos(a)*k,S=Math.sin(a)*k;d+="M"+wf(x+C*.3)+" "+wf(y+S*.3)+"L"+wf(x+C*.42)+" "+wf(y+S*.42)}return'<circle cx="'+wf(x)+'" cy="'+wf(y)+'" r="'+wf(.18*k)+'" fill="none" stroke="var(--c-dn)" stroke-width="'+wf(.07*k)+'"/><path d="'+d+'" stroke="var(--c-dn)" stroke-width="'+wf(.07*k)+'" stroke-linecap="round"/>'}
// s: the cells as in st. opt: mini, bare = without numbers, won, u = px per cell, err / hin: sets of cells (wrong, just set by a hint), an: stones fall and the rain fills up at the start,
// neu: set of cells whose stone is new, pv: how high the water stood before (then it rises or sinks from there), tag: [column, text, y] height of the stack at the finger, x: more to draw, vb: view box
function boardSVG(p,s,opt={}){const mini=opt.mini,bare=mini||opt.bare,g=bare?geo(p,1,mini):p.g0||(p.g0=geo(p)),{n,h,N}=p,L=g.ox,T=g.oy,done=opt.won,a=hgt(p,s),V=DA.level(p,a),Y=k=>T+h-1-k,XY=c=>[L+c%n,T+(c/n|0)],has=c=>{const i=c%n,k=rowOf(p,c);return a[i]<=k&&V[i]>k};let o="";
  {let d="";for(let i=1;i<n;i++)d+="M"+wf(L+i)+" "+T+"v"+h;for(let k=0;k<h;k++)d+="M"+L+" "+wf(T+k)+"h"+n;o+='<path d="'+d+'" stroke="var(--dm-g)" stroke-width="'+(mini?.05:.028)+'"/>';if(!g.wd)o+='<path d="M'+L+" "+T+"v"+h+"m"+n+" 0v-"+h+'" stroke="var(--dm-g)" stroke-width="'+(mini?.05:.028)+'" stroke-dasharray=".16 .12"/>'}
  // Water: one calm tinted body with a bright line on top. It is drawn column by column, so that each can rise on its own
  const was=i=>opt.an?a[i]:opt.pv?Math.max(opt.pv[i],0):V[i],mov=!!(opt.an||opt.pv);
  for(let i=0;i<n;i++){const d=V[i]-a[i];if(d<=0)continue;const H=d-.2,f=mov?Math.max(0,Math.min(1.6,(was(i)-a[i]-.2)/H)):1;o+='<rect x="'+wf(L+i)+'" y="'+wf(Y(V[i]-1)+.2)+'" width="1.004" height="'+wf(H+.004)+'" fill="var(--c-dv)" opacity="var(--dm-o)"'+(f!==1?' class="wr" style="--f:'+wf(f)+'"':"")+"/>"}
  for(let i=0;i<n;i++){const wt=j=>j>=0&&j<n&&V[j]===V[i]&&V[j]>a[j];if(!wt(i)||wt(i-1))continue;let j=i;while(wt(j+1))j++;const d=mov?V[i]-Math.max(was(i),a[i]):0;o+="<g"+(d?' class="wl" style="--d:'+d+'px"':"")+">"+wave(L+i,Y(V[i]-1)+.2,j-i+1,"var(--c-dw)",mini?.12:.075)+"</g>"}
  if(p.mode==="trocken"){const F=DA.level(p,a,true);let d="";for(let i=0;i<n;i++)if(F[i]>a[i])d+="M"+wf(L+i+.1)+" "+wf(Y(F[i]-1)+.2)+"h.8";if(d)o+='<path d="'+d+'" stroke="var(--c-dn)" stroke-width="'+(mini?.09:.05)+'" stroke-dasharray="'+(mini?".2 .1":".12 .11")+'" opacity=".85"/>'}
  for(let i=0;i<n;i++)for(let k=0;k<a[i];k++){if(k<p.base[i]){o+=rock(L+i,Y(k),mini,k===p.base[i]-1);continue}const c=cellOf(p,i,k),t=stone(L+i,Y(k),{mini,v:i*7+k*5+(i*k>>1)}),nw=opt.an||opt.neu&&opt.neu.has(c);o+='<g class="dst'+(opt.an?" an":nw?" nw":"")+'" data-c="'+c+'"'+(opt.an?' style="--w:'+(.1+k*.13+i*.035).toFixed(2)+'s"':"")+">"+t+"</g>"}
  if(!mini&&!done)for(let c=0;c<N;c++){const[x,y]=XY(c),w=has(c);if(s[c]===0&&p.boat[c%n]!==rowOf(p,c)-1)o+=X_(x+.5,y+.5+(w?.1:0),1,w?"var(--c-dw)":"");else if(s[c]===2)o+=w?'<g opacity=".55">'+drop(x+.5,y+.57,.66)+"</g>":drop(x+.5,y+.5,.8)}
  for(let i=0;i<n;i++)if(p.boat[i]!=null)o+=boat(L+i,Y(p.boat[i]),mini);
  // The ground with its drains, and the dams
  {const y=T+h,w=mini?.16:.13,m=wf(y+w/2);let d="M"+wf(L-g.wd)+" "+m;for(const q of p.dr)d+="H"+wf(L+q+.12)+"M"+wf(L+q+.88)+" "+m;o+='<path d="'+d+"H"+wf(L+n+g.wd)+'" stroke="var(--dm-b)" stroke-width="'+w+'"/>';
    for(const q of p.dr){const op=!a[q],e=mini?.2:.15;o+='<path d="M'+wf(L+q+.3)+" "+y+"v"+e+"m.2-"+e+"v"+e+"m.2-"+e+"v"+e+'" stroke="'+(op?"var(--c-dw)":"var(--dm-x)")+'" stroke-width="'+(mini?.1:.065)+'"/>';if(op)o+='<path d="M'+wf(L+q+.5)+" "+wf(y-.72)+'v.42m-.15-.15l.15 .15l.15-.15" fill="none" stroke="var(--c-dw)" stroke-width="'+(mini?.1:.06)+'" stroke-linecap="round" stroke-linejoin="round" opacity="'+(s[cellOf(p,q,0)]===0?.5:.9)+'"/>'}
    if(g.wd)for(const[x,z]of[[L-g.wd,p.wl],[L+n,p.wr]]){let t="";if(!mini)for(let k=1;k<z;k++)t+="M"+wf(x+.05)+" "+wf(y-k)+"h"+wf(g.wd-.1);o+='<rect x="'+wf(x+.03)+'" y="'+wf(y-z)+'" width="'+wf(g.wd-.06)+'" height="'+z+'" fill="var(--dm-r)" stroke="var(--dm-rl)" stroke-width="'+(mini?.09:.05)+'"/>'+(t?'<path d="'+t+'" stroke="var(--dm-rl)" stroke-width=".03"/>':"")}}
  for(const[q,k]of[[opt.hin,"ahi"],[opt.err,"aer"]])if(q)for(const c of q){const[x,y]=XY(c);o+='<rect class="'+k+'" x="'+wf(x+.08)+'" y="'+wf(y+.08)+'" width=".84" height=".84" rx=".16" stroke-width=".06"/>'}
  if(!bare){const ic=(h,x,y,k)=>'<g transform="translate('+wf(x-k/2)+" "+wf(y-k/2)+") scale("+k+')">'+h+"</g>";
    o+=p.su?ic(stone(0,0,{mini:1}),.26,T-.36,.36)+drop(.66,T-.36,.85):ic(stone(0,0,{mini:1}),.43,T-.36,.46)+drop(g.W-.43,T-.35,1.05);if(p.mode==="trocken")o+=sun(L+n/2,T-.38,.72);
    o+=["l","r","b"].map(q=>'<rect class="es" data-s="'+q+'"/>').join("");
    edges(p,s).forEach(e=>{const[x,y]=edgeOf(p,e),hid=e.hid&&!done,ok=done||!hid&&e.ok,bad=!hid&&!done&&e.ov;
      o+='<g class="ei" data-s="'+e.w+'" data-x="'+wf(x)+'" data-y="'+wf(y)+'" transform="translate('+wf(x)+" "+wf(y)+')">'+(ok?'<circle r=".36" fill="var(--okt)"/>':"")+TX(0,0,hid?"?":e.v,.48,hid?"var(--dm-h)":bad?"var(--dm-e)":ok?"var(--okn)":e.w==="l"?p.su?"var(--dm-t)":"var(--c-ds)":"var(--c-dw)",'style="font-weight:'+(ok||bad?700:500)+'"')+"</g>"})}
  if(opt.tag){const[i,t,y,k]=opt.tag,w=(t.length>1?1.35:1.15)*k,X=Math.max(w/2,Math.min(g.W-w/2,L+i+.5)),Q=Math.max(.5*k,y);o+='<rect x="'+wf(X-w/2)+'" y="'+wf(Q-.5*k)+'" width="'+wf(w)+'" height="'+wf(k)+'" rx="'+wf(.3*k)+'" fill="var(--dm-t)"/>'+TX(X,Q,t,.66*k,"var(--dm-k)",'style="font-weight:700"')}
  if(opt.x)o+=opt.x;const m=mini?.08:0,vb=opt.vb||[-m,-m,g.W+2*m,g.H+2*m].map(wf).join(" ");
  return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+vb+'" class="wsv'+(mini?" mini":"")+'"'+(opt.u?' width="'+Math.round(g.W*opt.u)+'" height="'+Math.round(g.H*opt.u)+'"':"")+">"+o+"</svg>"}
// Small boards by hand: heights of the stacks. Also the example of the help. co: columns that show their number
function hand(m,z,X={}){const n=z.length,h=X.h||n,p=DA.nums(Object.assign(DA.bare(m,n,h),{z,base:X.b||z.map(()=>0),wl:X.wl||0,wr:X.wr||0,dr:X.dr||[]})),bo=z.map((_,i)=>(X.bo||[]).includes(i)?p.V[i]-1:null);
  return DA.open({mode:m,n,h,z,b:p.base,w:[p.wl,p.wr],d:p.dr,st:p.S0,wa:p.W0,su:null,co:p.C0.map((v,i)=>(X.co||[]).includes(i)?v:null),bo,g:[]})}
const fillH=(p,z)=>{const s=st0(p);z.forEach((x,i)=>setH(p,s,i,x));return s};
const PICS={classic:["classic",[3,1,5,0,2]],boote:["boote",[3,1,4,0,2],{bo:[1]}],nachbarn:["classic",[3,1,1,4,2]],fels:["fels",[4,1,2,1,5],{b:[1,1,2,1,0]}],mauer:["mauer",[1,0,2,0,1],{wl:4,wr:3}],abfluss:["abfluss",[3,1,4,0,2],{dr:[3]}],trocken:["trocken",[4,1,0,2,5]],zahl:["classic",[3,0,1,2],{h:3}]};
// Small pictures of the types for the list, the start screen (an: stones fall, then the water rises) and the high scores
function miniSVG(k,an){if(k==="daily")k=dType(dKey());const nr=k==="verdeckt"||k==="summe",p=hand(...PICS[nr?"zahl":k]||PICS.classic),o={mini:1,an};
  if(nr){const T=(x,t,c)=>t.map((q,i)=>TX(x,i+.5,q,.8,q==="?"?"var(--dm-h)":c)).join("");o.x=k==="summe"?T(-.55,[1,4,4],"var(--dm-t)"):T(-.55,[1,"?",3],"var(--c-ds)")+T(4.55,[0,2,"?"],"var(--c-dw)");o.vb=k==="summe"?"-1.05 -1 5.2 5.2":"-1.1 -1.55 6.2 6.2"}
  // Ungleiche Nachbarn: a small cross between two stacks of the same height, this is not allowed
  if(k==="nachbarn")o.x='<path d="M1.78 2.6l.44 .44m0-.44l-.44 .44" stroke="var(--dm-k)" stroke-width=".36" stroke-linecap="round"/><path d="M1.78 2.6l.44 .44m0-.44l-.44 .44" stroke="var(--dm-e)" stroke-width=".18" stroke-linecap="round"/>';
  return boardSVG(p,fillH(p,p.z),o)}
// ---- Tagesrätsel: one puzzle per day (the same for everyone), the game type changes every day ----
// The order is fixed and separate from GRP, so new types don't change earlier days
const DTYPES=["classic","fels","trocken","verdeckt","boote","mauer","summe","abfluss","nachbarn"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dType=k=>DTYPES[Math.round(new Date(k+"T12:00:00").getTime()/864e5)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString(TXT.loc,{day:"numeric",month:"long"});
const dArg=k=>{let h=1779033703;for(const ch of"dm-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;const m=dType(k);return[m,szN(m,"mittel"),"mittel",h>>>0]};
function makeDaily(k){const p=DA.gen(...dArg(k));if(p)p.day=k;return p}
