// ---- Game types and drawing of the board ----
// n: name, d: short line in the list, r: rule at the top of the help
const MD={
  classic:{n:$t("Klassisch"),d:$t("Ein Gleis von A nach B, Zahlen am Rand"),r:""},
  daily:{n:$t("Tagesrätsel"),d:$t("Jeden Tag ein neues Rätsel"),r:$t("Jeden Tag ein neues Rätsel in Größe Mittel, die Spielvariante wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie.")},
  bahnhof:{n:$t("Bahnhöfe"),d:$t("Der Zug hält der Reihe nach bei 1, 2, 3"),r:$t("Der Zug fährt von A nach B und hält unterwegs an jedem Bahnhof, in der Reihenfolge der Nummern.")},
  fahrplan:{n:$t("Fahrplan"),d:$t("Jeder Bahnhof zählt die Felder ab A"),r:$t("Die Zahl an einem Bahnhof sagt, nach wie vielen Feldern der Zug dort ankommt. Das Feld neben A ist das erste. Gedrückt halten zeigt dir, wie lang ein Stück schon ist.")},
  tunnel:{n:$t("Tunnel"),d:$t("Das Gleis verschwindet und taucht woanders auf"),r:$t("Das Gleis fährt in einen Tunnel hinein und kommt aus dem anderen wieder heraus. In großen Rätseln gibt es zwei Tunnel, gleiche Zahlen gehören zusammen. In jeden Eingang führt genau ein Gleis.")},
  kreuz:{n:$t("Kreuzung"),d:$t("Über Brücken kreuzt das Gleis sich selbst"),r:$t("An den Brücken kreuzt das Gleis sich selbst: einmal darunter hindurch, einmal darüber, immer geradeaus. Für die Zahlen am Rand zählt eine Brücke als ein Feld.")},
  weiche:{n:$t("Weiche"),d:$t("Ein Gleis teilt sich, zwei Ziele"),r:$t("Auf dem gestrichelten Feld liegt eine Weiche: Dort treffen sich drei Gleise. So sind A, B und C miteinander verbunden.")},
  zwei:{n:$t("Zwei Linien"),d:$t("Zwei Gleise teilen sich das Feld"),r:$t("Ein Gleis führt von A nach B, ein zweites von C nach D. Sie berühren sich nicht im selben Feld, die Zahlen am Rand zählen beide zusammen.")},
  kurven:{n:$t("Kurven"),d:$t("Die Zahlen zählen nur die Kurven"),r:$t("Die Zahlen am Rand zählen hier nur die Kurven in ihrer Zeile oder Spalte. Gerade Stücke und die Felder A und B zählen nicht mit.")},
  luecken:{n:$t("Lücken"),d:$t("Manche Zahlen am Rand fehlen"),r:$t("Wo ein Fragezeichen steht, ist die Zahl nicht bekannt. Dort darf beliebig viel Gleis liegen, auch gar keins.")}};
// Order in the list and in the high scores: similar types together, from classic to exotic. [heading, types]
const GRP=[[$t("Original"),["classic","daily"]],[$t("Mit Halt"),["bahnhof","fahrplan"]],[$t("Durchs Gelände"),["tunnel","kreuz"]],[$t("Mehr Ziele"),["weiche","zwei"]],[$t("Andere Zahlen"),["kurven","luecken"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
// Sizes in cells (width x height); portrait format for the larger ones
const SZ={klein:{n:$t("Klein"),w:5,h:5},mittel:{n:$t("Mittel##Größe"),w:7,h:7},gross:{n:$t("Groß"),w:8,h:11},mega:{n:$t("Mega"),w:10,h:14}},SZK=["klein","mittel","gross","mega"];
const szOf=(m,z)=>[SZ[z].w,SZ[z].h],dimTx=p=>p.size[0]+"×"+p.size[1];
// Examples for the start screen, the list and the help: small fixed puzzles
const EXS={classic:[[5,5],7],bahnhof:[[5,5],3],fahrplan:[[5,5],5],tunnel:[[5,5],2],kreuz:[[5,5],4],weiche:[[5,5],6],zwei:[[5,5],1],kurven:[[4,4],3],luecken:[[4,4],8]},EXP={};
function exP(m){if(m==="daily")m=dType(dKey());if(!EXP[m])for(let k=0;k<20&&!EXP[m];k++)EXP[m]=SR.generate(m,EXS[m][0],"leicht",EXS[m][1]+k*100);return EXP[m]}

// ---- State of the board: one number per cell. Bits 0 to 3 = track towards N, E, S, W; XX = cross (nothing here); TT = sleepers (track here, shape still open) ----
const XX=16,TT=32,NV=[[0,-1],[1,0],[0,1],[-1,0]],CURVES=[3,6,9,12];
// Cells that can't be changed: given pieces, crossings, and signs a given piece leads into
const FX=new WeakMap();
function fixOf(p){let f=FX.get(p);if(f)return f;f={};for(const c in p.giv)f[c]=p.giv[c];for(const c in p.sp)if(p.sp[c].t==="x")f[c]=15;
  for(const c in p.sp)if(!f[c]&&/end|tun/.test(p.sp[c].t))for(let d=0;d<4;d++){const e=SR.nb(p,+c,d);if(e>=0&&f[e]>>(d^2)&1)f[c]=1<<d}
  FX.set(p,f);return f}
const fresh=p=>{const f=fixOf(p);return Array.from({length:p.w*p.h},(_,c)=>f[c]||0)};
// How many directions the track in this cell can have
const maxOf=(p,c)=>{const s=p.sp[c];return!s||s.t==="st"?2:s.t==="sw"?3:s.t==="x"?4:1};
const linked=(p,st,c,d)=>{const e=SR.nb(p,c,d);return e>=0&&!!(st[c]>>d&1)&&!!(st[e]>>(d^2)&1)};
// Everything connected with cell c. Crossings count as two cells: c = level, c + n = upright. from: the side the track comes in at the switch
function pieceOf(p,st,c0){const n=p.w*p.h,S=new Set(),q=[],from={},add=(c,d)=>{const k=p.sp[c]&&p.sp[c].t==="x"&&d!=null&&!(d&1)?c+n:c;if(!S.has(k)){S.add(k);q.push(k);if(d!=null)from[c]=d}};add(c0);
  while(q.length){const k=q.pop(),c=k%n,s=p.sp[c];for(let d=0;d<4;d++){if(s&&s.t==="x"&&k!==c0&&(d&1)===(k>=n?1:0))continue;if(linked(p,st,c,d))add(SR.nb(p,c,d),d^2)}
    if(s&&s.t==="tun")for(const e in p.sp)if(+e!==c&&p.sp[e].t==="tun"&&p.sp[e].i===s.i)add(+e)}
  return{S,from,len:S.size}}
const lineCells=p=>[...Array(p.w).keys()].map(x=>[...Array(p.h).keys()].map(y=>y*p.w+x)).concat([...Array(p.h).keys()].map(y=>[...Array(p.w).keys()].map(x=>y*p.w+x)));
// Columns, then rows: [number, reached so far]
function counts(p,st){const w=p.mode==="kurven"?c=>!p.sp[c]&&CURVES.includes(st[c]&15):c=>p.sp[c]||st[c]&(15|TT);return lineCells(p).map((l,i)=>[i<p.w?p.cols[i]:p.rows[i-p.w],l.reduce((a,c)=>a+(w(c)?1:0),0)])}
const solved=(p,st)=>p.sv.every((v,c)=>(st[c]&15)===v);

// ---- Drawing ----
// Room for the numbers on the left and at the top, and a little on the other two sides, in cells
const PL=.78,PE=.1;
// One piece of track, middle at 0,0, side length 1: rails and sleepers as lines, so they stay sharp at every size. from: side the switch opens from
function track(mask,mini,from){const F=v=>+v.toFixed(3),RW=mini?.09:.055,TW=mini?.09:.075,G=.145,H=.255;let t="",r="";const d=[0,1,2,3].filter(d=>mask>>d&1);
  const tie=(x,y,nx,ny)=>{t+="M"+F(x-nx*H)+" "+F(y-ny*H)+"L"+F(x+nx*H)+" "+F(y+ny*H)};
  const str=(a,s0,s1)=>{const[x,y]=NV[a],nx=-y,ny=x;for(const s of mini?[-.25,.25]:[-.375,-.125,.125,.375])if(s>s0&&s<s1)tie(x*s,y*s,nx,ny);for(const s of[G,-G])r+="M"+F(x*s0+nx*s)+" "+F(y*s0+ny*s)+"L"+F(x*s1+nx*s)+" "+F(y*s1+ny*s)};
  const cur=(a,b)=>{const cx=(NV[a][0]+NV[b][0])/2,cy=(NV[a][1]+NV[b][1])/2,A0=Math.atan2(NV[a][1]/2-cy,NV[a][0]/2-cx);let D=Math.atan2(NV[b][1]/2-cy,NV[b][0]/2-cx)-A0;while(D>Math.PI)D-=2*Math.PI;while(D<-Math.PI)D+=2*Math.PI;
    for(const k of mini?[.5]:[1/6,.5,5/6]){const w=A0+D*k,x=Math.cos(w),y=Math.sin(w);tie(cx+x*.5,cy+y*.5,x,y)}
    for(const s of[.5-G,.5+G])r+="M"+F(cx+Math.cos(A0)*s)+" "+F(cy+Math.sin(A0)*s)+"A"+s+" "+s+" 0 0 "+(D>0?1:0)+" "+F(cx+Math.cos(A0+D)*s)+" "+F(cy+Math.sin(A0+D)*s)};
  if(d.length===1)str(d[0],0,.5);else if(d.length===2)d[1]-d[0]===2?str(d[0],-.5,.5):cur(d[0],d[1]);
  else{const a=d.includes(from)?from:d[0];for(const b of d)if(b!==a)(b^a)===2?str(a,-.5,.5):cur(a,b)}
  return'<path class="ti" stroke-width="'+TW+'" d="'+t+'"/><path class="rl" stroke-width="'+RW+'" d="'+r+'"/>'}
// Signs on the board: ends, stations, tunnels, switch
function sign(q,mini,big,laid){const w=mini?.09:.055,tx=(t,z,y)=>'<text class="bt" font-size="'+z+'" y="'+((y||0)+z*.36).toFixed(3)+'">'+t+"</text>";
  if(q.t==="end")return'<rect class="sg" stroke-width="'+w+'" x="-.31" y="-.31" width=".62" height=".62" rx=".17"/>'+tx(q.s,.42);
  if(q.t==="st")return q.m?'<rect class="sg" stroke-width="'+w+'" x="-.36" y="-.24" width=".72" height=".48" rx=".24"/>'+tx(q.s,.34):'<circle class="sg" stroke-width="'+w+'" r=".29"/>'+tx(q.s,.36);
  if(q.t==="tun")return'<path class="sg" stroke-width="'+(mini?.1:.07)+'" stroke-linejoin="round" d="M-.31 .3V-.02A.31 .31 0 0 1 .31-.02V.3Z"/>'+(big?tx(q.i+1,.34,.05):'<path class="tm" d="M-.17 .3V0A.17 .17 0 0 1 .17 0V.3Z"/>');
  if(q.t==="sw")return'<rect class="swi" stroke-width="'+(mini?.07:.045)+'" stroke-dasharray=".12 .09" x="-.44" y="-.44" width=".88" height=".88" rx=".16"/>'+(laid?"":'<path class="swi" stroke-width=".07" stroke-linecap="round" d="M0 .24V.02M0 .06C0-.08-.17-.06-.17-.24M0 .06C0-.08 .17-.06 .17-.24"/>');
  return""}
const CROSSP="M-.1-.1L.1 .1M.1-.1L-.1 .1",SLEEP="M-.25-.25H.25M-.25 0H.25M-.25 .25H.25";
// st: state per cell. opt: u = px per cell, mini (list), won, anim (start screen: the track is laid piece by piece), err, hin, cm: sets of cells (wrong, just changed by a hint, piece under the finger)
function boardSVG(p,st,opt){opt=opt||{};const u=opt.u||40,mini=opt.mini,show=opt.won||opt.anim||mini,lab=!mini||p.w===4,L=lab?mini?.9:PL:.06,E=mini?.06:PE,W=(p.w+L+E)*u,H=(p.h+L+E)*u,X=v=>((v+L)*u).toFixed(1),f=v=>(v*u).toFixed(1),n=p.w*p.h,fx=fixOf(p),big=n>60;let s="",top="";
  const at=(c,h,cl,x)=>"<g"+(cl?' class="'+cl.trim()+'"':"")+(x||"")+' transform="translate('+X(c%p.w+.5)+" "+X((c/p.w|0)+.5)+") scale("+u.toFixed(2)+')">'+h+"</g>";
  // Given pieces lie on a slightly lighter cell
  if(!show)for(const c in p.giv)if(!p.sp[c])s+='<rect class="gvb" x="'+X(c%p.w+.03)+'" y="'+X((c/p.w|0)+.03)+'" width="'+f(.94)+'" height="'+f(.94)+'" rx="'+f(.1)+'"/>';
  let gr="";for(let i=0;i<=p.w;i++)gr+="M"+X(i)+" "+X(0)+"V"+X(p.h);for(let i=0;i<=p.h;i++)gr+="M"+X(0)+" "+X(i)+"H"+X(p.w);
  s+='<path class="gl" stroke-width="'+Math.max(mini?.6:1,u*.022).toFixed(2)+'" d="'+gr+'"/>';
  // Second line in violet, and the side from which the train reaches the switch
  const vi=new Set();if(p.mode==="zwei")for(const c in p.sp)if(p.sp[c].l)for(const k of pieceOf(p,st,+c).S)vi.add(k);
  const from=p.mode==="weiche"?pieceOf(p,st,p.A).from:{},ord=opt.anim?new Map(allWays(p).flatMap(w=>w.map((c,i)=>[c,i])).reverse()):null;
  for(let c=0;c<n;c++){const v=st[c],m=v&15,q=p.sp[c],cl=(fx[c]&&!show?" gv":"")+(vi.has(c)?" vi":"")+(opt.err&&opt.err.has(c)?" err":"")+(opt.hin&&opt.hin.has(c)?" hin":""),cm=k=>opt.cm&&opt.cm.has(k)?" cm":"",an=ord&&ord.has(c)?' style="--w:'+(.25+ord.get(c)*.075).toFixed(2)+'s"':"";
    if(v&XX&&!show)s+=at(c,'<path class="xx" stroke-width=".05" d="'+CROSSP+'"/>',cl);
    else if(v&TT&&!show)s+=at(c,'<path class="ti" stroke-width=".075" d="'+SLEEP+'"/>',cl);
    else if(q&&q.t==="x")s+=at(c,"<g"+(cm(c)?' class="cm"':"")+">"+track(10,mini)+'</g><rect class="gap" x="-.29" y="-.4" width=".58" height=".8"/><g'+(cm(c+n)?' class="cm"':"")+">"+track(5,mini)+"</g>"+(mini?"":'<path class="par" stroke-width=".05" d="M-.3-.42V.42M.3-.42V.42"/>'),cl+(an?" pce":""),an);
    else if(m)s+=at(c,track(m,mini,from[c]),cl+cm(c)+(an?" pce":""),an);
    if(q&&q.t!=="x")top+=at(c,sign(q,mini,big,m),q.l||vi.has(c)?"vi":"")}
  s+='<g class="trn"></g>'+top;
  if(lab){const N=counts(p,st);s+='<g class="num">'+N.map(([k,z],i)=>numTx(k,z,show,f(mini?.62:.4),i<p.w?X(i+.5):X(-L*.52),i<p.w?X(-L*.52):X(i-p.w+.5),mini)).join("");
    // Reminder in the corner: here the numbers count curves
    if(p.mode==="kurven")s+=curveIc(X(-L*.52),X(-L*.5),u*(mini?.75:.5));s+="</g>"}
  return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W.toFixed(1)+" "+H.toFixed(1)+'" class="sr'+(opt.won?" won":mini?" mini":"")+'">'+s+"</svg>"}
// Reached numbers stand bold and green on a pale green spot, as in Schiffe (Jo, 2026-12-30); on the small icons they stay plain gold
const numTx=(k,z,show,fs,x,y,mini)=>(k!=null&&!mini&&(show||z===k)?'<circle class="nmo" cx="'+x+'" cy="'+y+'" r="'+(fs*.88).toFixed(1)+'"/>':"")+'<text class="nm'+(k==null?" no":show||z===k?" ok":z>k?" ov":"")+'" font-size="'+fs+'" x="'+x+'" y="'+(+y+fs*.36).toFixed(1)+'">'+(k==null?"?":k)+"</text>";
const curveIc=(x,y,k)=>'<path class="cui" d="M-.38 .38V.1A.5 .5 0 0 1 .1-.38H.38" stroke-width=".13" transform="translate('+x+" "+y+") scale("+(+k).toFixed(1)+')"/>';

// ---- The train: engine and two wagons ----
// Every route of a puzzle as a list of cells: A to B, with a switch also A to C, with two lines also C to D
function allWays(p){const o=[p.way];if(p.mode==="weiche")o.splice(0,1,SR.trace(p,p.A,0),SR.trace(p,p.A,1));if(p.mode==="zwei")o.push(SR.trace(p,+Object.keys(p.sp).find(c=>p.sp[c].s==="C")));return o}
// Points along the middle of the track: [x, y, distance from the start]; through a tunnel the distance does not grow
function rail(p,W){const Q=[],C=c=>[c%p.w,c/p.w|0];let len=0;
  W.forEach((k,i)=>{const c=C(k),mid=e=>{if(e==null)return c;const q=C(e);return Math.abs(q[0]-c[0])+Math.abs(q[1]-c[1])>1?c:[(c[0]+q[0])/2,(c[1]+q[1])/2]},a=mid(W[i-1]),b=mid(W[i+1]),turn=a!==c&&b!==c&&a[0]!==b[0]&&a[1]!==b[1];
    for(let j=0;j<=12;j++){const t=j/12;let q;if(turn){const o=[a[0]+b[0]-c[0],a[1]+b[1]-c[1]],s=Math.sin(t*Math.PI/2),z=Math.cos(t*Math.PI/2);q=[0,1].map(m=>o[m]+(a[m]-o[m])*z+(b[m]-o[m])*s)}else q=[0,1].map(m=>a[m]+(b[m]-a[m])*t);
      const l=Q[Q.length-1];if(l){const e=Math.hypot(q[0]-l[0],q[1]-l[1]);if(e<1e-6)continue;if(e<.9)len+=e}Q.push([...q,len])}});
  return Q}
const ENGINE='<path class="tr" stroke-width=".05" stroke-linejoin="round" d="M-.33-.21H.1A.24 .21 0 0 1 .1 .21H-.33Z"/><rect class="tr2" x="-.24" y="-.12" width=".15" height=".24" rx=".04"/><circle class="tr2" cx=".12" r=".065"/>',WAGON='<path class="cp" stroke-width=".06" d="M.28 0H.46"/><rect class="tr" stroke-width=".05" x="-.29" y="-.2" width=".58" height=".4" rx=".08"/><path class="cp" stroke-width=".04" opacity=".6" d="M-.15-.08H.15M-.15 .08H.15"/>';
// Drives through the solved board svg, one route after the other (two lines at the same time). t0: start time, so a redrawn board goes on where it was
function drive(svg,p,u,t0,dur,still){const g=svg.querySelector(".trn"),two=p.mode==="zwei",R=allWays(p).map(w=>rail(p,w)),K=two?R.length:1;
  g.setAttribute("transform","translate("+((PL+.5)*u).toFixed(1)+" "+((PL+.5)*u).toFixed(1)+") scale("+u.toFixed(2)+")");
  g.innerHTML=Array.from({length:K},(_,i)=>"<g"+(i?' class="vi"':"")+">"+[2,1,0].map(k=>"<g>"+(k?WAGON:ENGINE)+"</g>").join("")+"</g>").join("");
  const step=now=>{if(!svg.isConnected)return;let x=still?1:Math.max(0,Math.min(1,(now-t0)/dur));const go=x<1;
    for(let i=0;i<K;i++){let Q=R[i],y=x;if(!two&&R.length>1){const j=Math.min(R.length-1,Math.floor(x*R.length));Q=R[j];y=x*R.length-j}
      const len=Q[Q.length-1][2],end=.3+(len-.72)*(y<.5?2*y*y*.5+y*.5:1-(2*(1-y)*(1-y)*.5+(1-y)*.5)),P=t=>{let a=0,b=Q.length-1;while(a<b){const m=a+b>>1;Q[m][2]<t?a=m+1:b=m}return Q[a]};
      [2,1,0].forEach((k,j)=>{const e=g.children[i].children[j],m=end-k*.8,a=P(m-.2),b=P(m+.2),off=m<-.1||Math.hypot(a[0]-b[0],a[1]-b[1])>.7;e.setAttribute("visibility",off?"hidden":"visible");
        if(!off)e.setAttribute("transform","translate("+((a[0]+b[0])/2).toFixed(3)+" "+((a[1]+b[1])/2).toFixed(3)+") rotate("+(Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI).toFixed(1)+")")})}
    if(go)requestAnimationFrame(step)};step(performance.now())}
const calm=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---- Tagesrätsel: one puzzle per day (the same for everyone), the game type changes every day ----
// The order is fixed and separate from GRP, so new types don't change earlier days
const DTYPES=["classic","tunnel","bahnhof","kurven","weiche","fahrplan","kreuz","luecken","zwei"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dType=k=>DTYPES[Math.round(new Date(k+"T12:00:00").getTime()/864e5)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString(TXT.loc,{day:"numeric",month:"long"});
// No time limit here: it would give a slow phone another puzzle than a fast one
function makeDaily(k){let h=1779033703;for(const ch of"sn-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;
  const m=dType(k),p=SR.generate(m,szOf(m,"mittel"),"mittel",h>>>0,1/0);p.day=k;return p}
