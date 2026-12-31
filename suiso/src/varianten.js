// ---- Game types and drawing of the board ----
// n: name, h: shorter one for the bar above the board, d: short line in the list, r: rule at the top of the help
const MD={
  classic:{n:$t("Klassisch"),d:$t("Becken füllen, bis alle Zahlen stimmen"),r:""},
  daily:{n:$t("Tagesrätsel"),d:$t("Jeden Tag ein neues Rätsel"),r:$t("Jeden Tag ein neues Rätsel in Größe Mittel, die Spielvariante wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie.")},
  verdeckt:{n:$t("Verdeckte Zahlen"),d:$t("Einige Zahlen am Rand fehlen"),r:$t("Ein Fragezeichen verrät seine Zahl nicht. Die übrigen Zahlen reichen für genau eine Lösung.")},
  daneben:{n:$t("Knapp daneben"),d:$t("Jede Zahl liegt um genau 1 daneben"),r:$t("Keine Zahl am Rand stimmt. In Wirklichkeit ist es immer genau ein nasses Feld mehr oder eines weniger. Bei einer 4 sind also 3 oder 5 Felder nass.")},
  fels:{n:$t("Felsen"),d:$t("Auf Felsen passt kein Wasser"),r:$t("In manchen Feldern liegt ein Fels. Dort passt kein Wasser hin, und das Feld zählt nie mit. Trennt ein Fels ein Becken in Teile, hat jeder Teil seinen eigenen Wasserstand.")},
  halb:{n:$t("Halbvoll"),d:$t("Wasser kann auch halbe Felder füllen"),r:$t("Das Wasser kann auch auf halber Höhe eines Feldes stehen. Ein halb volles Feld zählt ½. Tippe auf die Oberfläche, und das Wasser sinkt um ein halbes Feld.")},
  dampf:{n:$t("Dampf"),d:$t("In manchen Becken steigt Dampf auf"),r:$t("In den Becken mit den kleinen Thermometern ist kein Wasser, sondern Dampf. Er sammelt sich oben und füllt das Becken von oben nach unten. Die Zahlen zählen Wasser und Dampf zusammen.")},
  oel:{n:$t("Öl und Wasser"),d:$t("Öl schwimmt oben und hat eigene Zahlen"),r:$t("In jedem Becken kann unten Wasser und darüber Öl stehen. Beides wird getrennt gezählt: Die innere Zahl am Rand gilt für das Wasser, die äußere für das Öl.")},
  rohr:{n:$t("Rohre"),d:$t("Verbundene Becken stehen gleich hoch"),r:$t("Ein Rohr verbindet zwei Becken. In beiden steht das Wasser gleich hoch, soweit ihre Wände reichen.")},
  waben:{n:$t("Waben"),d:$t("Sechsecke mit Zahlen in drei Richtungen"),r:$t("Die Felder sind Sechsecke. Die Zahlen links gelten für die waagerechten Reihen, die Zahlen rechts für die beiden schrägen Richtungen. Der kleine Strich zeigt, wohin die Reihe läuft. Bei einem Fragezeichen fehlt die Zahl.")},
  dampfoel:{n:$t("Dampf, Öl und Wasser"),h:$t("Dampf, Öl, Wasser"),d:$t("Kombination aus Dampf, Öl und verdeckten Zahlen"),r:$t("In den Becken mit den kleinen Thermometern sammelt sich Dampf von oben nach unten. In den anderen Becken kann unten Wasser und darüber Öl stehen. Die innere Zahl am Rand zählt Wasser und Dampf zusammen, die äußere das Öl. Bei einem Fragezeichen fehlen beide Zahlen.")},
  pipeline:{n:$t("Pipeline"),d:$t("Kombination aus Öl, Rohren und verdeckten Zahlen"),r:$t("In jedem Becken kann unten Wasser und darüber Öl stehen. Ein Rohr verbindet zwei Becken. In beiden stehen Wasser und Öl gleich hoch, soweit ihre Wände reichen. Die innere Zahl am Rand gilt für das Wasser, die äußere für das Öl. Bei einem Fragezeichen fehlen beide Zahlen.")},
  dampfwaben:{n:$t("Dampfwaben"),d:$t("Kombination aus Dampf, Waben und verdeckten Zahlen"),r:$t("Die Felder sind Sechsecke mit Zahlen in drei Richtungen. In den Becken mit den kleinen Thermometern ist kein Wasser, sondern Dampf. Er füllt das Becken von oben nach unten. Die Zahlen zählen Wasser und Dampf zusammen. Bei einem Fragezeichen fehlt die Zahl.")}};
const has=WS.has; // has(mode, rule): "Extrem" combines the rules of other types, see MIX in suiso-core.js
// Order in the list and in the high scores: similar types together, from classic to exotic. [heading, types]
const GRP=[[$t("Original"),["classic","daily"]],[$t("Andere Zahlen"),["verdeckt","daneben"]],[$t("Im Becken"),["fels","halb"]],[$t("Nicht nur Wasser"),["dampf","oel"]],[$t("Ganz anders"),["rohr","waben"]],[$t("Extrem"),["dampfoel","pipeline","dampfwaben"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
const SZ={klein:{n:$t("Klein"),w:6},mittel:{n:$t("Mittel##Größe"),w:8},gross:{n:$t("Groß"),w:10},mega:{n:$t("Mega"),w:12}},SZK=["klein","mittel","gross","mega"];
// Waben: length of a side, the board has 3n(n-1)+1 cells
const szN=(m,z)=>has(m,"waben")?SZK.indexOf(z)+3:SZ[z].w,cellsN=n=>3*n*(n-1)+1,szTx=(m,z)=>has(m,"waben")?String(cellsN(szN(m,z))):SZ[z].w+"×"+SZ[z].w;
const dimTx=p=>has(p.mode,"waben")?$t("{n} Waben",{n:cellsN(p.n)}):p.n+"×"+p.n;
// ---- State ----
// Three numbers per variable (a tank, or two joined by a pipe): x = last row with crosses, o = first row with oil, w = first row with water.
// Rows count from the dry end of the tank: from the top, with steam from the bottom. o = w: no oil; w ends in .5: that row is half full. So the water is always level
const vH=v=>v.y1-v.y0+1,eOf=(v,y)=>v.gas?v.y1-y:y-v.y0,st0=p=>p.V.flatMap(v=>[-1,vH(v),vH(v)]);
// What the player sees in a cell: null open, 0 dry, 1 half full, 2 full, 3 oil; undefined on a rock
function valOf(p,st,i){if(p.rock.has(i))return;const k=p.own[i]*3,e=eOf(p.V[p.own[i]],p.C[i].y),w=st[k+2];return e>=w?2:e+.5===w?1:e>=st[k+1]&&has(p.mode,"oel")?3:e<=st[k]?0:null}
const valsOf=(p,st)=>p.C.map((_,i)=>valOf(p,st,i)),wetV=v=>v===1||v===2;
// The solution as a state, crosses included
const solSt=p=>p.V.flatMap((v,k)=>{const H=vH(v);let o=H,w=H;for(const c of v.c){const e=eOf(v,p.C[c].y),x=p.sol[c];if(x===3)o=Math.min(o,e);if(x===2)w=Math.min(w,e)}for(const c of v.c)if(p.sol[c]===1)w=eOf(v,p.C[c].y)+.5;o=Math.min(o,w);return[Math.floor(o)-1,o,w]});
// Sum of a line as entered: k = 1 oil, else water and steam; in units of ½
const sumL=(l,val,k)=>l.c.reduce((a,c)=>a+(k?val[c]===3?2:0:val[c]===3?0:val[c]||0),0);
// The numbers of a line: [k, what is shown], none when hidden
const numsOf=(p,l)=>l.hid?[]:has(p.mode,"oel")?[[0,l.s&63],[1,l.s>>6]]:[[0,l.lie?l.s0:l.s]];
// Reached: the sum fits. In "Knapp daneben" one more or less, but not before something is entered there. over: too much for sure
const okN=(l,q,s,val)=>l.lie?Math.abs(q-s)===2&&(q>0||l.c.every(c=>val[c]!==null)):q===s,overN=(l,q,s)=>q>s+(l.lie?2:0);
const half=q=>q%2?(q>1?q>>1:"")+"½":String(q/2);
// ---- Drawing ----
// Everything in units of a cell. hd: space for the numbers at the edge
let uid=0;const wf=x=>(+x).toFixed(3),TX=(x,y,t,s,c,e)=>'<text x="'+wf(x)+'" y="'+wf(y+s*.355)+'" font-size="'+wf(s)+'" fill="'+c+'" '+(e||"")+">"+t+"</text>";
function geo(p,bare){const n=p.n;if(has(p.mode,"waben")){const w=2*n-1,k=bare?0:.85;return{hx:1,ox:k,oy:bare?0:.8,W:w+(bare?0:k+.42),H:(w-1)*.866+1.155+(bare?0:1.62)}}
  const hd=bare?0:has(p.mode,"oel")?1.5:.94,w=Math.max(...p.C.map(c=>c.x))+1,h=Math.max(...p.C.map(c=>c.y))+1;return{ox:hd,oy:hd,W:w+hd+(bare?0:.06),H:h+hd+(bare?0:.06)}}
const dimOf=p=>{const g=p.g0||(p.g0=geo(p));return[g.W,g.H]};
// Left upper corner of a cell
const cellXY=(p,i,g)=>{g=g||p.g0||(p.g0=geo(p));const c=p.C[i];return g.hx?[g.ox+c.x/2,g.oy+c.y*.866]:[g.ox+c.x,g.oy+c.y]};
// e: [x1, y1, x2, y2] lines where the water touches a rock of the same tank, so its edge is closed there too (Jo, 2026-12-30)
// Water of one tank as one shape: a light tint that fades only a little towards the bottom (Jo, 2026-12-30), below a wavy surface. cs: [{x, y, h: height of the surface in the cell, top}]
const TINT=d=>.34-.1*Math.min(1,d/5);
// low: oil right above the surface of the water ends in the same wave, a narrow gap above it (Jo, 2026-12-30). 0 = no gap
const OGAP=.05;
function pool(cs,hx,col,cl,mini){const id="wg"+(++uid),y0=Math.min(...cs.map(c=>c.y));let d="",w="";
  for(const{x,y,h,top,e,low}of cs){for(const[a,b,c,z]of e||[])w+="M"+wf(x+a)+" "+wf(y+Math.max(b,top?h:0))+"L"+wf(x+c)+" "+wf(y+z);const X=wf(x),b=hx?"V"+wf(y+.866)+"L"+wf(x+.5)+" "+wf(y+1.1547)+"L"+X+" "+wf(y+.866)+"Z":low?"V"+wf(y+1.2-(OGAP?OGAP+(mini?.055:.0375):0))+"q-.25.11-.5 0t-.5 0Z":"V"+wf(y+1.002)+"H"+X+"Z";
    if(top){const q="M"+X+" "+wf(y+h)+"q.25-.11 .5 0t.5 0";d+=q+b;w+=q}else d+=hx?"M"+X+" "+wf(y+.2887)+"L"+wf(x+.5)+" "+wf(y)+"L"+wf(x+1)+" "+wf(y+.2887)+b:"M"+X+" "+wf(y-.002)+"h1.002"+b}
  return'<g class="'+cl+'"><linearGradient id="'+id+'" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="'+wf(y0)+'" y2="'+wf(y0+5)+'">'+[0,1,2,3,4,5].map(i=>'<stop offset="'+i/5+'" stop-color="'+col+'" stop-opacity="'+wf(TINT(i))+'"/>').join("")+'</linearGradient><path d="'+d+'" fill="url(#'+id+')"/><path d="'+w+'" fill="none" stroke="'+col+'" stroke-width="'+(mini?.11:.075)+'" stroke-linecap="round"/></g>'}
// Oil: bubbles on top of its tint, so the colour is not the only difference
const oilB=(x,y,top,m)=>(top?[[.28,.56,.06],[.7,.66,.08],[.4,.84,.05]]:[[.68,.18,.055],[.28,.36,.075],[.72,.58,.065],[.35,.8,.055]]).map(([a,b,r])=>'<circle cx="'+wf(x+a)+'" cy="'+wf(y+b)+'" r="'+r*(m?1.2:1)+'" fill="none" stroke="var(--wso)" stroke-width="'+(m?.06:.04)+'"/>').join("");
// Steam: a tint like the water, three curls of the same size in every cell and a lower edge like a cloud (Jo, 2026-12-31). cs: [{x, y, low = this is its lower edge}]
const HXP=(x,y)=>"M"+wf(x)+" "+wf(y+.2887)+"l.5-.2887l.5 .2887v.5773l-.5 .2887l-.5-.2887Z",cellD=(x,y,hx)=>hx?HXP(x,y):"M"+wf(x)+" "+wf(y)+"h1.002v1.002h-1.002Z";
function cloud(cs,hx,m){let d="",w="",k="";for(const{x,y,low}of cs){const X=wf(x);for(const a of hx?[.28,.5,.72]:[.24,.5,.76])k+="M"+wf(x+a)+" "+wf(y+(hx?.67:.65))+(hx?"q-.1-.12 0-.24t0-.24":"q-.1-.13 0-.26t0-.26");if(!low){d+=cellD(x,y,hx);continue}
    const e="M"+X+" "+wf(y+(hx?.78:.74))+"a.2.17 0 0 0 .334 0a.2.19 0 0 0 .333 0a.2.17 0 0 0 .333 0";w+=e;d+=e+(hx?"V"+wf(y+.2887)+"l-.5-.2887l-.5 .2887Z":"V"+wf(y)+"H"+X+"Z")}
  return'<g class="wsS"><path d="'+d+'" fill="var(--wst)" fill-opacity=".2"/><path d="'+k+'" fill="none" stroke="var(--wst)" stroke-width="'+(m?.068:.045)+'" stroke-linecap="round" opacity=".8"/><path d="'+w+'" fill="none" stroke="var(--wst)" stroke-width="'+(m?.1:.065)+'" stroke-linecap="round" stroke-linejoin="round"/></g>'}
// Thermometer: tube with bulb and the column in it, x = its middle, y = its top
const thermo=(x,y)=>'<g fill="none" stroke="var(--wst)" stroke-linecap="round"><path d="M'+wf(x-.055)+" "+wf(y+.255)+"V"+wf(y+.055)+"a.055 .055 0 0 1 .11 0v.2a.1 .1 0 1 1-.11 0Z"+'" stroke-width=".034" stroke-linejoin="round"/><path d="M'+wf(x)+" "+wf(y+.16)+'v.18" stroke-width=".045"/><circle cx="'+wf(x)+'" cy="'+wf(y+.338)+'" r=".052" fill="var(--wst)" stroke="none"/></g>';
const X_=(x,y,k=1)=>'<path d="M'+wf(x-.14*k)+" "+wf(y-.14*k)+"l"+.28*k+" "+.28*k+"m0-"+.28*k+"l-"+.28*k+" "+.28*k+'" stroke="var(--wsx)" stroke-width=".06" stroke-linecap="round" fill="none"/>';
const stone=(x,y)=>'<g transform="translate('+wf(x)+" "+wf(y)+')"><path d="M.14 .72Q.1 .5 .24 .34T.55 .16Q.78 .18 .86 .44T.8 .8Q.5 .9 .2 .84Q.15 .8 .14 .72Z" fill="var(--wsr)" stroke="var(--wsh)" stroke-width=".04"/><path d="M.32 .42Q.42 .3 .56 .3M.62 .52l.1 .14" fill="none" stroke="var(--wsh)" stroke-width=".04" stroke-linecap="round"/></g>';
// Pipe through a wall: a grey metal tube with shine, a flange at each end and a collar with bolts on the wall (Jo, 2026-12-30)
function pipeG(x,y,m){const id="wg"+(++uid),k=m?1.45:1,b=(x,w,h,r)=>'<rect x="'+wf(x-w/2)+'" y="'+wf(-h)+'" width="'+w+'" height="'+wf(2*h)+'" rx="'+r+'" fill="url(#'+id+')" stroke="#33363a" stroke-width="'+(m?.035:.025)+'"/>';
  return'<g transform="translate('+wf(x)+" "+wf(y)+") scale("+k+')"><linearGradient id="'+id+'" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="-.21" y2=".21">'+[[0,"#6d7176"],[.27,"#e9ebed"],[.42,"#b9bdc1"],[.68,"#83888d"],[.9,"#54585d"],[1,"#6d7176"]].map(([o,c])=>'<stop offset="'+o+'" stop-color="'+c+'"/>').join("")+"</linearGradient>"+
    b(0,.66,.125,0)+(m?"":'<path d="M-.22-.12V.12M.22-.12V.12" stroke="#33363a" stroke-opacity=".35" stroke-width=".02"/>')+b(-.33,.1,.2,.03)+b(.33,.1,.2,.03)+b(0,.17,.185,.03)+(m?"":'<g fill="#3d4145"><circle cy="-.115" r=".028"/><circle cy=".115" r=".028"/></g>')+"</g>"}
const SQE=[[1,0,1,1],[0,0,0,1],[0,1,1,1],[0,0,1,0]],HXE=[[1,.2887,1,.866],[0,.2887,0,.866],[1,.866,.5,1.1547],[0,.866,.5,1.1547],[.5,0,1,.2887],[.5,0,0,.2887]],HX6="M.5 0L1 .2887V.866L.5 1.1547L0 .866V.2887Z";
// Sides of a wet cell that touch a rock without a wall between; the upper one not where the surface is
const rockE=(p,i,top)=>p.rock.size?p.C[i].n.flatMap((q,k)=>q!=null&&p.rock.has(q)&&p.C[q].w===p.C[i].w&&!(top&&k===3)?[SQE[k]]:[]):[];
// Where the number of a line stands: its place, and the direction in which its line runs into the board
function edgeOf(p,l){const g=p.g0||(p.g0=geo(p)),C=p.C;if(!g.hx)return l.k==="r"?[g.ox-.44,g.oy+C[l.c[0]].y+.5,1,0]:[g.ox+C[l.c[0]].x+.5,g.oy-.44,0,1];
  const c=l.c.reduce((a,b)=>l.k==="r"?C[b].x<C[a].x?b:a:l.k==="d"===C[b].y>C[a].y?b:a),[x,y]=cellXY(p,c);return l.k==="r"?[x-.42,y+.577,1,0]:l.k==="d"?[x+.98,y+1.41,-.5,-.866]:[x+.98,y-.256,-.5,.866]}
// val: what every cell shows (valsOf). opt: mini, bare = without numbers, won, u = px per cell, err / hin: sets of cells (wrong, just set by a hint), sel {i, k}: line whose number was tapped, an: water rises at the start
function boardSVG(p,val,opt={}){const mini=opt.mini,bare=mini||opt.bare,g=bare?geo(p,1):p.g0||(p.g0=geo(p)),hx=g.hx,C=p.C,done=opt.won,S=[],xy=i=>cellXY(p,i,g);let s="",wl="",over="";
  const hat=(t,y,q)=>p.T[t].c.some(i=>C[i].y===y&&q(val[i]));
  if(hx)C.forEach((c,i)=>{const[x,y]=xy(i);s+='<path d="'+HX6+'" transform="translate('+wf(x)+" "+wf(y)+')" fill="none" stroke="var(--wsg)" stroke-width="'+(mini?.05:.03)+'"/>'});
  else{const w=g.W-g.ox-(bare?0:.06),h=g.H-g.oy-(bare?0:.06);let d="";for(let a=1;a<w;a++)d+="M"+(g.ox+a)+" "+g.oy+"v"+h;for(let a=1;a<h;a++)d+="M"+g.ox+" "+(g.oy+a)+"h"+w;s+='<path d="'+d+'" stroke="var(--wsg)" stroke-width="'+(mini?.05:.028)+'"/>'}
  // Tanks for steam are faintly violet from the start and carry a small thermometer (Jo, 2026-12-31)
  const gas=C.map((c,i)=>i).filter(i=>p.T[C[i].t].gas);
  if(gas.length)s+='<path d="'+gas.map(i=>{const[x,y]=xy(i);return cellD(x,y,hx)}).join("")+'" fill="var(--wst)" fill-opacity=".12"/>'+cloud(gas.filter(i=>val[i]===2).map(i=>{const[x,y]=xy(i);return{x,y,low:!hat(C[i].t,C[i].y+1,z=>z===2)}}),hx,mini);
  const A={},O={};C.forEach((c,i)=>{const[x,y]=xy(i),v=val[i],t=p.T[c.t],cy=y+(hx?.577:.5);
    if(p.rock.has(i))s+=stone(x,y);
    else if(t.gas){if(v!==2&&!mini&&c.y===t.y0&&!t.c.some(j=>C[j].y===c.y&&C[j].x<c.x))s+=thermo(x+(hx?.2:.175),y+(hx?.29:.11))}
    else if(wetV(v))(A[c.t]=A[c.t]||[]).push({x,y,h:hx?.42:v===1?.5:.2,top:!hat(c.t,c.y-1,wetV),e:rockE(p,i,!hat(c.t,c.y-1,wetV))});
    else if(v===3){const top=!hat(c.t,c.y-1,z=>z===3);(O[c.t]=O[c.t]||[]).push({x,y,h:.2,top,low:c.n[2]!=null&&C[c.n[2]].t===c.t&&wetV(val[c.n[2]])});over+=oilB(x,y,top,mini)}
    if(v===0&&!done&&!mini)over+=X_(x+.5,cy);
    c.n.forEach((q,k)=>{if(q!=null&&(C[q].w===c.w||q<i))return;const e=(hx?HXE:SQE)[k];wl+="M"+wf(x+e[0])+" "+wf(y+e[1])+"L"+wf(x+e[2])+" "+wf(y+e[3])});
    if(opt.hin&&opt.hin.has(i))S.push('<rect class="ahi" x="'+wf(x+.08)+'" y="'+wf(cy-.42)+'" width=".84" height=".84" rx=".18" stroke-width=".05"/>');
    if(opt.err&&opt.err.has(i))S.push('<rect class="aer" x="'+wf(x+.1)+'" y="'+wf(cy-.4)+'" width=".8" height=".8" rx=".18" stroke-width=".06"/>')});
  let q=0;for(const k in O)s+=pool(O[k],hx,"var(--wso)","wsO",mini);for(const k in A)s+=pool(A[k],hx,"var(--wa)","wsW"+(opt.an?' an" style="--w:'+(.2+q++*.18).toFixed(2)+"s":""),mini);
  s+=over+'<path d="'+wl+'" fill="none" stroke="var(--wsl)" stroke-width="'+(mini?.13:.075)+'" stroke-linecap="round" stroke-linejoin="round"/>';
  (p.X.pipe||[]).forEach(([a,b])=>{const[x,y]=xy(Math.max(a,b));s+=pipeG(x,y+(mini?.62:.66),mini)});
  s+=S.join("");
  if(!bare){const sel=opt.sel,two=has(p.mode,"oel");
    if(sel){const l=p.L[sel.i];if(hx){const q=l.c.map(i=>xy(i)).sort((a,b)=>a[1]-b[1]||a[0]-b[0]),a=q[0],b=q[q.length-1];s+='<path d="M'+wf(a[0]+.5)+" "+wf(a[1]+.577)+"L"+wf(b[0]+.5)+" "+wf(b[1]+.577)+'" stroke="var(--wsf)" stroke-width=".8" stroke-linecap="round" opacity=".3"/>'}
      else{const[x,y]=xy(l.c[0]),r=l.k==="r",n=l.c.length;s+='<rect x="'+wf(x+.05)+'" y="'+wf(y+.05)+'" width="'+(r?n-.1:.9)+'" height="'+(r?.9:n-.1)+'" rx=".3" fill="none" stroke="var(--wsf)" stroke-width=".07"/>'}}
    if(!hx)s+=["l","t"].map(q=>'<rect class="es" data-s="'+q+'"/>').join("");
    p.L.forEach((l,i)=>{const[x,y,dx,dy]=edgeOf(p,l),L=numsOf(p,l),put=(k,q,h)=>{s+='<g class="ei" data-i="'+i+'" data-k="'+k+'" transform="translate('+wf(x-(two&&k?.6*dx:0))+" "+wf(y-(two&&k?.6*dy:0))+')"><circle class="eb" r="'+(two?.3:.42)+'"/>'+q+h+"</g>"};
      const tick=hx&&l.k!=="r"?'<path d="M'+wf(dx*.36)+" "+wf(dy*.36)+"l"+wf(dx*.13)+" "+wf(dy*.13)+'" stroke="var(--wsh)" stroke-width=".045" stroke-linecap="round"/>':"",ring=k=>sel&&sel.i===i&&(sel.k||0)===k?'<circle r="'+(two?.29:.41)+'" fill="none" stroke="var(--wsf)" stroke-width=".05"/>':"";
      if(!L.length)return put(0,tick,TX(0,0,"?",.48,"var(--wsh)",'style="font-weight:500"'));
      for(const[k,n]of L){const c=sumL(l,val,k),ok=done||okN(l,c,n,val),bad=!done&&overN(l,c,n),t=half(n),b=t.length;
        put(k,(ok?'<ellipse rx="'+(two?.285:b>1?.4:.36)+'" ry="'+(two?.285:.36)+'" fill="var(--okt)"/>':"")+ring(k)+(k?"":tick),TX(0,0,t,b>2?.36:two?b>1?.36:.44:.48,bad?"var(--wse)":ok?"var(--okn)":two?k?"var(--wso)":"var(--wa)":"var(--wsn)",'style="font-weight:'+(ok||bad?700:500)+'"'))}})}
  const m=mini?.12:0,M=Math.max(g.W,g.H),vb=mini?[g.W/2-M/2-m,g.H/2-M/2-m,M+2*m,M+2*m]:[0,0,g.W,g.H];
  return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+vb.map(wf).join(" ")+'" class="wsv'+(mini?" mini":"")+'"'+(opt.u?' width="'+Math.round(g.W*opt.u)+'" height="'+Math.round(g.H*opt.u)+'"':"")+">"+(opt.x||"")+s+"</svg>"}
// Small pictures of the types, made by hand, for the list, the start screen (an: the water rises) and the high scores
function miniSVG(k,an){if(k==="daily")k=dType(dKey());const mp=(m,rows,X={})=>{const p=WS.mk(m,has(m,"waben")?2:rows.length,[...rows.join("")],X);p.mode=m;return p},Q=s=>[...s.replace(/ /g,"")].map(Number),o={mini:1,an};let p,v,x="";
  if(k==="waben"){p=mp("waben",["aa","bbc","bc"]);v=Q("00 022 22")}
  else if(k==="fels"){p=mp("fels",["aab","aab","ccc"],{rock:[3,7]});v=Q("002 022 200")}
  else if(k==="halb"){p=mp("halb",["aab","acb","ccb"]);v=Q("001 212 222")}
  else if(k==="dampf"){p=mp("dampf",["aabb","aabb","ccdd","ccdd"],{gas:[1,2]});v=Q("0022 2200 2200 0022")}
  else if(k==="oel"){p=mp("oel",["aabb","aabb","aacc","aacc"]);v=Q("0033 3322 3333 2222")}
  else if(k==="rohr"){p=mp("rohr",["ccb","acb","aab"],{pipe:[[7,8]]});v=Q("220 222 222")}
  else if(k==="dampfoel"){p=mp(k,["aabb","aabb","ccdd","ccdd"],{gas:[1,2]});v=Q("3322 2200 2233 0022")}
  else if(k==="pipeline"){p=mp(k,["ccb","acb","aab"],{pipe:[[7,8]]});v=Q("330 323 222")}
  else if(k==="dampfwaben"){p=mp(k,["aa","bbc","bc"],{gas:[1]});v=Q("00 220 02")}
  else if(k==="verdeckt"||k==="daneben"){p=mp("classic",["aab","acb","ccb"]);v=Q("000 202 222");const T=(a,b,t)=>{x+=TX(a,b,t,.74,t==="?"?"var(--wsh)":"var(--wsn)")},A=k==="verdeckt"?["?",1,"?"]:[1,2,3];(k==="verdeckt"?[0,"?",3]:[1,1,2]).forEach((t,i)=>T(-.58,i+.5,t));A.forEach((t,i)=>T(i+.5,-.58,t));
    return boardSVG(p,v,Object.assign(o,{x})).replace(/viewBox="[^"]*"/,'viewBox="-1.08 -1.08 4.24 4.24"')}
  else{p=mp("classic",["aabb","acbb","accd","ccdd"]);v=Q("0000 2022 2220 2222")}
  return boardSVG(p,v,o)}
// ---- Tagesrätsel: one puzzle per day (the same for everyone), the game type changes every day ----
// The order is fixed and separate from GRP, so new types don't change earlier days
const DTYPES=["classic","fels","waben","verdeckt","dampf","halb","rohr","daneben","oel"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dType=k=>DTYPES[Math.round(new Date(k+"T12:00:00").getTime()/864e5)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString(TXT.loc,{day:"numeric",month:"long"});
function makeDaily(k){let h=1779033703;for(const ch of"ws-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;
  const m=dType(k),p=WS.gen(m,szN(m,"mittel"),"mittel",h>>>0);if(p)p.day=k;return p}
// ---- What the player's state leaves open ----
// D: bit mask of the options of every variable that fit the entries
const optsOf=(p,val)=>p.V.map(v=>{let m=0;v.o.forEach((o,j)=>{if(v.c.every(c=>val[c]==null||(o.get(c)||0)===val[c]))m|=1<<j});return m});
// Ways to reach the number of line i with the pieces of its tanks: [text, still possible], the same pieces count once. k = 1: oil
function waysOf(p,i,k,val){const l=p.L[i],s=numsOf(p,l).find(q=>q[0]===k)[1],goal=l.lie?[s-2,s+2]:[s],max=Math.max(...goal),D=optsOf(p,val);let M=new Map([["",[[],0,true]]]);
  for(const v of l.v){const A=new Map();for(const[q,J]of v.G){const a=has(p.mode,"oel")?k?(q>>6):q&63:q,f=J.some(j=>D[v.i]>>>j&1);A.set(a,A.get(a)||f)}
    const N=new Map();for(const[L,q,f]of M.values())for(const[a,g]of A){if(q+a>max)continue;const z=a?[...L,a].sort((x,y)=>y-x):L,key=z.join();if(N.has(key)){if(f&&g)N.get(key)[2]=true}else N.set(key,[z,q+a,f&&g])}M=N}
  return[...M.values()].filter(x=>goal.includes(x[1])).map(([L,,f])=>[L.length?L.map(half).join(" + "):$t("nichts"),f,L.length]).sort((a,b)=>b[1]-a[1]||a[2]-b[2])}
