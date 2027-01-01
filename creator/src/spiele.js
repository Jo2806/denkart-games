// The games on paper: sizes, generator call, drawing and rules. Everything is drawn in cells (1 = one cell of the game),
// the page decides how many millimetres a cell has. A drawing G knows ln, re, ci, po, tx (see zeichnen.js).
// c: cell size in mm · sz(v): sizes of a variant · foot(v,s): room in cells [w,h] · gen(v,s,lv,seed) · draw(G,p,solution)
const INK="#111111",MID="#8b8b8b",SOFT="#c4c4c4",PALE="#e6e6e6",WHITE="#ffffff",SOL="#111111";
// Colour or black and white: BUNT follows the book (seite and aufbau set it). fb(colour, grey) picks the one that is printed.
let BUNT=true;const fb=(c,g)=>BUNT?c:g;
const GO="#e3a92b",GOL="#fbe6ae",VI="#8a5fb0",VIL="#dccbec",RO="#c8402f",BL="#3f78b8",BLL="#d5e5f5",GR="#4f9a55",GRL="#d6ebd3",ORL="#fbdcc2";
// Symbols in the grid have fixed colours of their own, whatever the theme of the app or the colour of the cover (Jo, 2026-12-28)
const ROCK="#a48a6e",SHIP="#2f6aa8",WOLF="#a3622f",WOLLE="#fff0cf",GESICHT="#6d4a35";
const TINT=[GOL,BLL,GRL,VIL,ORL];
// One tint per area, so that neighbours differ. of: area of every cell (null = none), w: cells in a row
function faerbe(of,w){const nb=new Map(),C=new Map(),add=(a,b)=>{if(a==null||b==null||a===b)return;for(const[x,y]of[[a,b],[b,a]]){if(!nb.has(x))nb.set(x,new Set());nb.get(x).add(y)}};of.forEach((a,i)=>{if(i%w<w-1)add(a,of[i+1]);add(a,of[i+w])});for(const a of of){if(a==null||C.has(a))continue;let c=0;while([...(nb.get(a)||[])].some(b=>C.get(b)===c))c++;C.set(a,c)}return a=>TINT[C.get(a)%5]}
const LVN={leicht:1,mittel:2,schwer:3},ZK=["k","n","m","g","x"],ZN={k:$t("klein"),n:$t("klein"),m:$t("mittel##Größe"),g:$t("groß"),x:$t("mega")};
// Name of a size: the grid, or a word where the grid says nothing
const zName=(g,v,z)=>{const s=SPIELE[g].sz(v)[z];return g==="kazu"||g==="denki"?ZN[z]:g==="schiffe"?FLEETS[s][0]+"×"+FLEETS[s][0]:Array.isArray(s)?s[0]+"×"+s[1]:s+"×"+s};
// The word on a gate of Schaltkreis, not wider than w. The key stays German, the pictures ask for it
const baustein=(G,x,y,k,z,w)=>{const t={UND:$t("UND"),ODER:$t("ODER"),"NUR 1":$t("NUR 1")}[k]||k;G.tx(x,y,t,TXT.lang==="de"?z:Math.min(z,w/TW(t,1,"B")),{b:1})};
const E={},eng=g=>E[g]||(E[g]=M[g]());
const R32=()=>Math.floor(Math.random()*1e6)+1;
const rngOf=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const S3=Math.sqrt(3);
// Grid with thin inner lines and a strong frame
function grid(G,x,y,w,h,o={}){for(let i=1;i<w;i++)G.ln(x+i,y,x+i,y+h,o.w||.022,o.c||MID);for(let j=1;j<h;j++)G.ln(x,y+j,x+w,y+j,o.w||.022,o.c||MID);if(o.frame!==0)G.re(x,y,w,h,{s:INK,w:o.frame||.05})}
// Rundweg: length of a side in cells. A honeycomb is 9 mm wide, next to squares of 7.4 mm (Jo, 2026-12-28)
const slK=m=>m==="waben"?.7:m==="fliesen"?.85:1;
const hexPts=(x,y,r)=>[0,1,2,3,4,5].map(k=>[x+r*Math.sin(k*Math.PI/3),y-r*Math.cos(k*Math.PI/3)]);
const star=(x,y,r)=>Array.from({length:10},(_,k)=>{const q=k%2?r*.45:r,a=k*Math.PI/5;return[x+q*Math.sin(a),y-q*Math.cos(a)]});
const moon=(G,x,y,r,c)=>{const P=[];for(let k=0;k<=16;k++){const a=-.9+k*(2*Math.PI-1.4)/16+.6;P.push([x+r*Math.cos(a),y+r*Math.sin(a)])}for(let k=0;k<=12;k++){const a=(-.3+2*Math.PI-.5)-k*(2*Math.PI-1.7)/12;P.push([x+r*.42+r*.78*Math.cos(a),y-r*.12+r*.78*Math.sin(a)])}G.po(P,{f:c})};
const arrow=(G,x,y,a,l,c,w)=>{const u=Math.cos(a),v=Math.sin(a);G.ln(x-u*l,y-v*l,x+u*l*.6,y+v*l*.6,w||.06,c);const t=[x+u*l,y+v*l];G.po([t,[x+u*l*.3-v*l*.5,y+v*l*.3+u*l*.5],[x+u*l*.3+v*l*.5,y+v*l*.3-u*l*.5]],{f:c})};
// Stausee: a dressed stone, a drop, a boat with its water line at y
const mauerstein=(G,x,y,v=0,k=1)=>{G.re(x-.45*k,y-.45*k,.9*k,.9*k,{f:fb("#dccbb0","#bdbdbd"),s:INK,w:.05*k,r:.1*k});const a=v%3;G.ln(x-.24*k,y+(a-1)*.18*k,x+(a===1?.02:.2)*k,y+(a-1)*.18*k,.045*k,fb("#a98f68","#7d7d7d"))};
const tropf=(G,x,y,k=1)=>{const P=[[x,y-.25*k]];for(let i=0;i<=16;i++){const a=-.35+i*(Math.PI+.7)/16;P.push([x+.165*k*Math.cos(a),y+.06*k+.165*k*Math.sin(a)])}G.po(P,{f:fb("#8fbbe6","#d4d4d4"),s:fb(BL,INK),w:.045*k})};
const kahn=(G,x,y,k=1)=>{G.po([[x-.36*k,y],[x+.36*k,y],[x+.22*k,y+.26*k],[x-.22*k,y+.26*k]],{f:fb("#8a5a2b","#444444")});G.ln(x,y,x,y-.62*k,.05*k,INK);G.po([[x+.05*k,y-.6*k],[x+.33*k,y-.1*k],[x+.05*k,y-.1*k]],{f:WHITE,s:INK,w:.04*k})};
// Magnete: a pole with its sign, a tile from the middle of one cell to the middle of another (v: null open, 0 empty, 1 or 2 the pole at x, y), a nut of iron
const pol=(G,x,y,v,k=1)=>{G.ci(x,y,.33*k,{f:v===1?fb("#f2c75c",WHITE):fb("#a9c9ea","#c9c9c9"),s:fb(v===1?"#a8780f":"#2b62a0",INK),w:.035*k});G.ln(x-.17*k,y,x+.17*k,y,.085*k,INK);if(v===1)G.ln(x,y-.17*k,x,y+.17*k,.085*k,INK)};
const magnet=(G,x,y,dx,dy,v,o={})=>{const l=Math.hypot(dx,dy)||1e-6,a=dx/l,b=dy/l,f=v===0?"#dedede":!o.hx||v!=null?WHITE:0,s={f,s:INK,w:o.fest?.075:.045},q=(u,w)=>[x+u*a-w*b,y+u*b+w*a];
  // no G.mat here: a turned drawing has no finer lines than 0.07 of a cell
  if(o.hx){const t=.39,P=[];for(let k=0;k<=12;k++){const c=Math.PI/2+k*Math.PI/12;P.push(q(t*Math.cos(c),t*Math.sin(c)))}for(let k=0;k<=12;k++){const c=-Math.PI/2+k*Math.PI/12;P.push(q(l+t*Math.cos(c),t*Math.sin(c)))}G.po(P,s)}
  else G.re(Math.min(x,x+dx)-.44,Math.min(y,y+dy)-.44,Math.abs(dx)+.88,Math.abs(dy)+.88,{...s,r:.14});
  const t=o.hx?.39:.44;for(let i=1;i<=(l>1.5?2:1);i++){const u=l>1.5?i-.5:l/2;G.ln(...q(u,-t),...q(u,t),.022,"#9a9a9a")}
  if(v===0){const u=o.hx?.22:.28,w=o.hx?.15:.28;G.ln(...q(-u,w),...q(l+u,-w),.05,"#777777")}if(v){pol(G,x,y,v);pol(G,x+dx,y+dy,3-v)}};
const mutterE=(G,x,y,k=1)=>{G.po(hexPts(x,y,.37*k),{f:"#9a9a9a",s:INK,w:.045*k});G.ci(x,y,.16*k,{f:WHITE,s:INK,w:.045*k})};
const all4=(a,b,c,d)=>({k:a,m:b,g:c,x:d});
// Wasserstand: a wavy line from x on, b wide, and the unpacked puzzles
const welle=(x,y,b,a,n=1)=>Array.from({length:8*n+1},(_,i)=>[x+b*i/(8*n),y-a*Math.sin(i*Math.PI/4)]),WASSER=new WeakMap();
// Wasserstand: a grey metal pipe through a wall, shaded in bands; k: scale
function rohr(G,x,y,k){const T=(X,w,h,r)=>{X=x+X*k;w*=k;h*=k;G.re(X-w/2,y-h,w,2*h,{f:"#969a9e",r:r*k});for(const[a,b,c]of[[.08,.5,"#c3c6c8"],[.14,.42,"#dfe1e2"],[.2,.33,"#fafafa"],[.5,.7,"#adb0b3"]])G.re(X-w/2,y-h+2*h*a,w,2*h*(b-a),{f:c});G.re(X-w/2,y-h,w,2*h,{s:"#3a3d40",w:.02*k,r:r*k})};
  T(0,.66,.125,0);T(-.33,.1,.2,.03);T(.33,.1,.2,.03);T(0,.17,.185,.03);for(const d of[-1,1])G.ci(x,y+d*.115*k,.028*k,{f:"#2b2d30"})}
// Bitmuster: the most commands a variant allows in a size, the cell in "Im Quadrat", and the sign of a command (h: height of its box)
const bitMax=(v,s)=>({classic:[4,5,5,6],maske:[4,5,5,6],zahl:[4,5,5,6],sperr:[5,5,5,6],kasten:[4,5,6,6],luecke:[4,5,5,6],doppelt:[5,5,6,6],zwischen:[5,5,6,7],quad:[4,5,6,6]})[v][(v==="doppelt"?[4,6,8,10]:v==="quad"?[3,4,5,6]:[4,6,8,12]).indexOf(s)],bitQ=n=>n<5?.8:n<6?.68:.6;
function befehl(G,x,y,c,h){const k=c[0],u=h*.5,halb=(X,r)=>{G.ci(X,y,r,{f:WHITE,s:INK,w:u*.09});G.po(Array.from({length:13},(_,i)=>[X+r*Math.sin(i*Math.PI/12),y-r*Math.cos(i*Math.PI/12)]),{f:INK})};
  if(k==="S"||k==="V"){const n=+c.slice(1);arrow(G,x-u*.5,y,k==="S"?n>0?Math.PI:0:n>0?-Math.PI/2:Math.PI/2,u*.48,INK,u*.12);G.tx(x+u*.5,y,String(Math.abs(n)),u*1.05,{b:1})}
  else if(k==="M"){G.ln(x,y-u*.7,x,y+u*.7,u*.08,INK,[u*.18,u*.14]);G.po([[x-u*.2,y-u*.5],[x-u*.2,y+u*.5],[x-u*.85,y+u*.5]],{s:INK,w:u*.09,f:WHITE});G.po([[x+u*.2,y-u*.5],[x+u*.2,y+u*.5],[x+u*.85,y+u*.5]],{s:INK,w:u*.09,f:INK})}
  else if(k==="I")halb(x,u*.58);
  else if(k==="H"){G.re(x-u*.95,y-u*.52,u*1.9,u*1.04,{s:"#777777",w:u*.07,d:[u*.18,u*.14],r:u*.2});halb(x+u*.45,u*.36)}
  else if(k==="P")G.tx(x,y,"+1",u*1.1,{b:1});
  else if(k==="T"){const r=u*.58,P=Array.from({length:19},(_,i)=>{const a=-.9-i*Math.PI*1.5/18;return[x+r*Math.cos(a),y+r*Math.sin(a)]});G.po(P,{s:INK,w:u*.12,open:1,cap:1});const[a,b]=P[0];G.po([[a+u*.34,b+u*.24],[a+u*.2,b-u*.36],[a-u*.26,b+u*.1]],{f:INK})}
  else if(k==="Z"){const q=u*.42;for(let i=0;i<3;i++){G.re(x+(i-1.5)*q*1.2,y-u*.62,q,q,{f:i!==1?INK:WHITE,s:INK,w:u*.07});for(const j of[1,2])G.re(x+(i-1.5)*q*1.2,y-u*.62+j*q*1.15,q,q*.8,{s:SOFT,w:u*.06})}}
  else{const t={A:$t("UND"),O:$t("ODER"),X:$t("XOR")}[k];G.tx(x,y,t,Math.min(u*.85,h*1.5/TW(t,1,"B")),{b:1})}}
// The signs of the three games of round 7, drawn around 0,0 in a cell of 1. a: turned by quarter turns
const bezug=(L,n=7)=>{const P=[L[0]];for(let i=1;i<L.length;i+=3){const a=P[P.length-1],[b,c,d]=[L[i],L[i+1],L[i+2]];for(let k=1;k<=n;k++){const t=k/n,u=1-t;P.push([0,1].map(j=>u*u*u*a[j]+3*u*u*t*b[j]+3*u*t*t*c[j]+t*t*t*d[j]))}}return P},
  gedreht=(P,a,x,y,k=1)=>P.map(([u,v])=>{for(let i=0;i<(a||0);i++)[u,v]=[-v,u];return[x+u*k,y+v*k]}),
  HUELLE=bezug([[-.05,.23],[-.13,.18],[-.29,.06],[-.29,-.12],[-.29,-.27],[-.2,-.42],[0,-.42],[.2,-.42],[.29,-.27],[.29,-.12],[.29,.06],[.13,.18],[.05,.23]]),
  SCHNUR=bezug([[0,.24],[.06,.29],[.05,.33],[0,.36],[-.05,.39],[-.03,.43],[0,.46]]),STEIN=[[-.35,.38],[-.37,.16],[-.27,-.08],[-.08,-.25],[.06,-.28],[.19,-.21],[.33,.03],[.37,.2],[.35,.38]],
  ballon=(G,x,y,o={})=>{const k=o.k||1,c=fb(VI,INK);G.po(gedreht(SCHNUR,o.a,x,y,k),{s:c,w:.045*k,open:1,cap:1});G.po(gedreht(HUELLE,o.a,x,y,k),{f:fb(VIL,WHITE),s:c,w:.06*k})},
  brocken=(G,x,y,o={})=>{const k=o.k||1;G.po(gedreht(STEIN,o.a,x,y,k),{f:fb("#c2c5cc","#bdbdbd"),s:"#4a4a4a",w:.055*k});G.po(gedreht([[-.17,.03],[-.03,-.1]],o.a,x,y,k),{s:"#4a4a4a",w:.04*k,open:1,cap:1})},
  balken=(G,x,y)=>{G.re(x-.45,y-.45,.9,.9,{f:"#8f8f8f",r:.08});for(const d of[-.5,-.17,.17,.5])G.ln(x+Math.max(-.38,d-.38),y+Math.min(.38,d+.38),x+Math.min(.38,d+.38),y+Math.max(-.38,d-.38),.035,"#c9c9c9")},
  netz=(G,x,y)=>{const c=fb(BL,"#5a5a5a");G.re(x-.42,y-.42,.84,.84,{s:c,w:.05,r:.1});for(const d of[-.2,0,.2]){G.ln(x+d,y-.42,x+d,y+.42,.028,c);G.ln(x-.42,y+d,x+.42,y+d,.028,c)}},
  schrank=(G,x,y,k=1)=>{G.re(x-.4*k,y-.4*k,.8*k,.8*k,{f:"#7d7d7d",r:.1*k});for(const d of[-.17,.02,.21]){G.ln(x-.22*k,y+d*k,x+.07*k,y+d*k,.05*k,"#d6d6d6");G.ci(x+.23*k,y+d*k,.032*k,{f:"#d6d6d6"})}},
  rechner=(G,x,y,o={})=>{const k=o.k||1;G.re(x-.32*k,y-.31*k,.64*k,.46*k,{f:WHITE,s:INK,w:.06*k,r:.06*k});G.ln(x,y+.15*k,x,y+.29*k,.06*k,INK);G.ln(x-.16*k,y+.3*k,x+.16*k,y+.3*k,.06*k,INK)},
  // zwei: the second kind is hollow, so it can be told apart without colour
  virus=(G,x,y,zwei,k=1)=>{const c=zwei?fb(VI,INK):fb(RO,INK);for(let i=0;i<8;i++){const a=i*Math.PI/4,u=Math.cos(a)*k,v=Math.sin(a)*k;G.ln(x+u*.2,y+v*.2,x+u*.34,y+v*.34,.055*k,c);G.ci(x+u*.35,y+v*.35,.042*k,{f:c})}G.ci(x,y,.22*k,{f:zwei?WHITE:c,s:c,w:.055*k});const d=zwei?c:WHITE;G.ci(x-.075*k,y-.05*k,.043*k,{f:d});G.ci(x+.08*k,y+.07*k,.043*k,{f:d})},
  mauer=(G,x,y,o={})=>{const k=o.k||1,c=o.c||fb("#9a7416",INK);G.re(x-.36*k,y-.31*k,.72*k,.62*k,{f:o.f||fb(GOL,WHITE),s:c,w:.05*k,r:.06*k});for(const d of[-.105,.105])G.ln(x-.36*k,y+d*k,x+.36*k,y+d*k,.038*k,c);for(const[u,v]of[[0,-.31],[-.17,-.105],[.17,-.105],[0,.105]])G.ln(x+u*k,y+v*k,x+u*k,y+(v+.205)*k,.038*k,c);if(o.weg)for(const s of[-1,1])G.ln(x-.42*k,y-.4*k*s,x+.42*k,y+.4*k*s,.07*k,fb(RO,INK))};
const DIMN={5:0,7:1,8:2,10:3},DIMR={3:0,4:1,5:2,6:3};
const SPIELE={
sudoku:{n:"Sudoku",c:8.4,
  sz:v=>v==="windoku"?{m:9}:v==="jigsaw"||v==="killer"?{k:6,m:9}:all4(6,9,12,16),foot:(v,s)=>[s,s],
  gen:(v,s,lv,r)=>eng("sudoku").generate(s,...({6:[2,3],9:[3,3],12:[3,4],16:[4,4]})[s],LVN[lv],r,9000,{mode:v}),
  ziel:$t("Jede Ziffer einmal pro Zeile, Spalte und Block."),
  schritte:[[$t("Zeile"),$t("In jeder Zeile kommt jede Ziffer genau einmal vor.")],[$t("Spalte"),$t("In jeder Spalte kommt jede Ziffer genau einmal vor.")],[$t("Block"),$t("Und auch in jedem dick umrandeten Block genau einmal.")]],
  tipp:$t("In großen Rätseln geht es nach der 9 mit A, B, C weiter."),
  draw(G,p,sol){const N=p.N,rc=i=>[i%N,i/N|0],SYM="123456789ABCDEFG",reg=i=>p.reg?p.reg[i]:(i/N/p.br|0)*N+(i%N/p.bc|0);
    if(p.mode==="windoku")for(const[a,b]of[[1,1],[1,5],[5,1],[5,5]])G.re(b,a,3,3,{f:fb(GOL,PALE)});
    if(BUNT&&p.mode==="jigsaw"){const T=faerbe([...p.reg],N);for(let i=0;i<N*N;i++)G.re(i%N,i/N|0,1.01,1.01,{f:T(p.reg[i])})}
    const kf=Array(N*N).fill(null);(p.cages||[]).forEach((c,k)=>c.c.forEach(i=>kf[i]=k));const KT=BUNT&&p.cages?faerbe(kf,N):()=>WHITE;
    if(BUNT&&p.cages)kf.forEach((k,i)=>k!=null&&G.re(i%N,i/N|0,1.01,1.01,{f:KT(k)}));
    if(p.mode==="diag"){G.ln(0,0,N,N,.09,fb("#f2c45a",SOFT));G.ln(N,0,0,N,.09,fb("#f2c45a",SOFT))}
    if(p.mode==="par")for(let i=0;i<N*N;i++){const m=+p.mk[i];if(m){const[x,y]=rc(i);m===1?G.ci(x+.5,y+.5,.4,{f:fb(GOL,PALE)}):G.re(x+.11,y+.11,.78,.78,{f:fb(BLL,PALE)})}}
    grid(G,0,0,N,N,{frame:0});
    for(let i=0;i<N*N;i++){const[x,y]=rc(i);if(x<N-1&&reg(i)!==reg(i+1))G.ln(x+1,y,x+1,y+1,.045,INK);if(y<N-1&&reg(i)!==reg(i+N))G.ln(x,y+1,x+1,y+1,.045,INK)}
    G.re(0,0,N,N,{s:INK,w:.055});
    for(const c of p.cages||[]){const S=new Set(c.c),q=.09;for(const i of c.c){const[x,y]=rc(i),h=(a,b)=>x+a>=0&&x+a<N&&y+b>=0&&y+b<N&&S.has(i+a+b*N),l=h(-1,0),r=h(1,0),u=h(0,-1),d=h(0,1),D=(a,b,e,f)=>G.ln(x+a,y+b,x+e,y+f,.022,INK,[.09,.07]);
        if(!u)D(l?0:q,q,r?1:1-q,q);if(!d)D(l?0:q,1-q,r?1:1-q,1-q);if(!l)D(q,u?0:q,q,d?1:1-q);if(!r)D(1-q,u?0:q,1-q,d?1:1-q);
        if(u&&l&&!h(-1,-1)){D(0,q,q,q);D(q,0,q,q)}if(u&&r&&!h(1,-1)){D(1,q,1-q,q);D(1-q,0,1-q,q)}if(d&&l&&!h(-1,1)){D(0,1-q,q,1-q);D(q,1,q,1-q)}if(d&&r&&!h(1,1)){D(1,1-q,1-q,1-q);D(1-q,1,1-q,1-q)}}
      const[x,y]=rc(Math.min(...c.c)),t=String(c.s);G.re(x+.05,y+.04,.13+t.length*.16,.27,{f:KT(kf[c.c[0]])});G.tx(x+.08,y+.185,t,.27,{a:"s",b:1})}
    if(p.mode==="gt"||p.mode==="dots")for(let i=0;i<N*N;i++){const[x,y]=rc(i);for(const k of[0,1]){const m=+p.mk[2*i+k];if(!m)continue;const X=x+(k?.5:1),Y=y+(k?1:.5);
        if(p.mode==="dots"){G.ci(X,Y,.115,{f:m===1?INK:WHITE,s:INK,w:.035})}
        else{const d=(m===1?1:-1)*.1,P=k?[[X-.15,Y-d],[X,Y+d],[X+.15,Y-d]]:[[X-d,Y-.15],[X+d,Y],[X-d,Y+.15]];G.po(k?[[X-.2,Y-.13],[X+.2,Y-.13],[X+.2,Y+.13],[X-.2,Y+.13]]:[[X-.13,Y-.2],[X+.13,Y-.2],[X+.13,Y+.2],[X-.13,Y+.2]],{f:WHITE});G.po(P,{s:INK,w:.05,open:1})}}}
    for(let i=0;i<N*N;i++){const[x,y]=rc(i),g=p.giv[i];if(g)G.tx(x+.5,y+.5,SYM[g-1],.64,{m:1});else if(sol)G.tx(x+.5,y+.5,SYM[p.sol[i]-1],.62,{})}}},
kakuro:{n:"Summen",c:7.5,
  sz:v=>v==="mal"?{k:[6,6],m:[9,9],g:[10,13]}:v==="pm"?{k:[6,6],m:[9,9],g:[10,13]}:all4([6,6],[9,9],[10,13],[12,16]),foot:(v,s)=>s,
  gen(v,s,lv,r){return eng("kakuro").generate(s[0],s[1],LVN[lv],r,8000,v)},
  ziel:$t("Ziffern, die ihre Summe ergeben."),
  schritte:[[$t("Eintragen"),$t("In jedes weiße Feld kommt eine Ziffer von 1 bis 9.")],[$t("Summen"),$t("Rechts oben im grauen Feld steht die Summe der Felder rechts daneben, links unten die Summe der Felder darunter.")],[$t("Nichts doppelt"),$t("Innerhalb einer Reihe kommt keine Ziffer zweimal vor.")]],
  draw(G,p,sol,v){const{W,H}=p,s=p.sol,m=p.mode||v,at=(x,y)=>x<W&&y<H?s[y*W+x]:0;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(s[i])continue;const run=(dx,dy)=>{const o=[];for(let a=x+dx,b=y+dy;at(a,b);a+=dx,b+=dy)o.push(at(a,b));return o},h=run(1,0),d=run(0,1),mul=(l,c)=>m==="mal"||m==="pm"&&c?l.reduce((a,b)=>a*b,1):l.reduce((a,b)=>a+b,0),hid=m==="hid"&&p.x?p.x[i]:0;
        G.re(x,y,1,1,{f:"#dedede"});if(h.length||d.length)G.ln(x,y,x+1,y+1,.022,MID);
        const fs=t=>t.length>4?.25:t.length>3?.29:t.length>2?.34:.4;
        if(h.length){const t=hid&1?"?":String(mul(h));G.tx(x+.95,y+.26,t,fs(t),{b:1,a:"e"})}if(d.length){const t=hid&2?"?":String(mul(d,1));G.tx(x+.06,y+.76,t,fs(t),{b:1,a:"s"})}}
    if(m==="par")s.forEach((c,i)=>{if(c&&p.x[i]&1){const x=i%W,y=i/W|0;c%2?G.ci(x+.5,y+.5,.38,BUNT?{f:GOL}:{s:MID,w:.03}):G.re(x+.14,y+.14,.72,.72,BUNT?{f:BLL}:{s:MID,w:.03})}});
    grid(G,0,0,W,H,{c:"#6f6f6f"});
    if(m==="gt")s.forEach((c,i)=>{if(!c)return;const x=i%W,y=i/W|0;for(const k of[0,1])if(p.x[i]>>k&1){const b=k?s[i+W]:s[i+1],d=(c>b?1:-1)*.1,X=x+(k?.5:1),Y=y+(k?1:.5);G.re(X-(k?.2:.13),Y-(k?.13:.2),k?.4:.26,k?.26:.4,{f:WHITE});G.po(k?[[X-.15,Y-d],[X,Y+d],[X+.15,Y-d]]:[[X-d,Y-.15],[X+d,Y],[X-d,Y+.15]],{s:INK,w:.05,open:1})}});
    if(sol)s.forEach((c,i)=>c&&G.tx(i%W+.5,(i/W|0)+.5,String(c),.62,{}))}},
skyline:{n:"Hochhäuser",c:8.8,li:v=>v==="platz"?0:.75,
  sz:v=>v==="hex"?null:v==="luege"||v==="frei"||v==="sonne"||v==="park"||v==="platz"?{k:4,m:5,g:6}:all4(4,5,6,8),foot:(v,s)=>v==="platz"?[s,s]:[s+1.5,s+1.5],
  gen:(v,s,lv,r)=>eng("skyline").generate(v,s,LVN[lv],r,8000),
  ziel:$t("Bau eine Stadt mit der richtigen Aussicht."),
  schritte:[[$t("Häuser bauen"),$t("In jedes Feld kommt ein Hochhaus. Seine Zahl sagt, wie viele Stockwerke es hat.")],[$t("Jede Höhe einmal"),$t("In jeder Zeile und Spalte kommt jede Höhe von 1 bis zur Breite des Feldes genau einmal vor.")],[$t("Aussicht"),$t("Eine Zahl am Rand sagt, wie viele Häuser du von dort siehst. Höhere verdecken niedrigere dahinter.")]],
  draw(G,p,sol){const N=p.N,m=p.mode,o=m==="platz"?0:.75;G.at(o,o,()=>{
      if(m==="diag"){G.ln(0,0,N,N,.09,fb("#f6d88a",PALE));G.ln(N,0,0,N,.09,fb("#f6d88a",PALE))}
      grid(G,0,0,N,N);
      if(m==="platz"){p.sol.forEach((h,i)=>{if(h)return;const x=i%N,y=i/N|0;G.re(x,y,1,1,{f:fb(GOL,PALE)});const t=(k,a,b)=>k!=null&&G.tx(x+a,y+b,String(k),.32,{b:1});
          // the two numbers of a street stand on its market square: a looks to the start, b to the end
          t(p.a[y],.2,.5);t(p.b[y],.8,.5);t(p.a[N+x],.5,.21);t(p.b[N+x],.5,.79);G.ci(x+.5,y+.5,.07,{f:MID})});grid(G,0,0,N,N)}
      else{const L=Array.from({length:2*N},(_,k)=>k<N?[[-.4,k+.5],[N+.4,k+.5]]:[[k-N+.5,-.4],[k-N+.5,N+.4]]);if(m==="diag")L.push([[-.35,-.35],[N+.35,N+.35]],[[N+.35,-.35],[-.35,N+.35]]);
        L.forEach(([A,B],k)=>[[p.a[k],A],[p.b[k],B]].forEach(([t,q],e)=>{if(t==null)return;if(m==="frei"&&e)G.re(q[0]-.3,q[1]-.27,.6,.54,{s:MID,w:.03});G.tx(q[0],q[1],String(t),.48,{b:1})}))}
      if(m==="sonne")p.lit.forEach((l,i)=>{const x=i%N+.2,y=(i/N|0)+.2;if(l){G.ci(x,y,.085,{f:fb(GO,WHITE),s:fb(GO,INK),w:.03});for(let k=0;k<8;k++){const a=k*Math.PI/4;G.ln(x+.12*Math.cos(a),y+.12*Math.sin(a),x+.165*Math.cos(a),y+.165*Math.sin(a),.025,fb(GO,INK))}}else moon(G,x,y,.13,fb(VI,"#777777"))});
      const tree=(x,y)=>{G.po([[x,y-.28],[x+.22,y+.12],[x-.22,y+.12]],{f:fb(GR,"#777777")});G.re(x-.04,y+.12,.08,.14,{f:fb("#80573a","#777777")})};
      p.sol.forEach((h,i)=>{const x=i%N+.5,y=(i/N|0)+.5;if(p.giv.includes(i))h?G.tx(x,y,String(h),.62,{b:1}):m==="park"&&tree(x,y);else if(sol&&m!=="platz"||sol&&h)h?G.tx(x,y,String(h),.6,{}):m==="park"&&tree(x,y)})})}},
michi:{n:"Zahlenweg",c:8,
  sz:v=>v==="waben"?all4([4,5],[6,7],[7,10],[9,13]):v==="ring"?all4([5,6],[6,7],[8,11],[10,14]):v==="springer"?{k:[5,5],m:[6,6],g:[7,9]}:v==="wegweiser"?{k:[4,4],m:[5,5],g:[6,7]}:all4([5,5],[7,7],[8,10],[10,13]),
  foot:(v,s)=>v==="waben"?[s[0]+.5,(s[1]-1)*S3/2+2/S3]:s,
  gen:(v,s,lv,r)=>eng("michi").generate(v,s,lv,r),
  ziel:$t("Ein Weg durch alle Felder, Zahl für Zahl."),
  schritte:[[$t("Alle Zahlen"),$t("Trage alle Zahlen ein, von der 1 bis zur größten. Jede kommt genau einmal vor.")],[$t("Nachbarn"),$t("Aufeinanderfolgende Zahlen liegen direkt nebeneinander oder übereinander.")],[$t("Anfang und Ende"),$t("Die erste und die letzte Zahl sind eingekreist, wenn sie schon dastehen.")]],
  draw(G,p,sol){const g=p.g||(p.g=eng("michi").board(p.mode,p.size,p.hole?new Set(p.hole):null)),W=p.size[0],H=p.size[1],P=g.P.map(([x,y])=>g.hex?[x+.5+(y&1?.5:0),y*S3/2+1/S3]:[x+.5,y+.5]),L0=p.len[0],two=p.mode==="zwei",giv=new Set(p.given),lab=k=>two&&k>=L0?k-L0+1:k+1,at=[];p.sv.forEach((c,k)=>at[c]=k);
    if(g.hex)P.forEach(([x,y])=>G.po(hexPts(x,y,1/S3),{s:"#6f6f6f",w:.03}));
    else{if(p.hole){const S=new Set(p.hole);for(let i=0;i<W*H;i++)if(S.has(i))G.re(i%W,i/W|0,1,1,{f:"#5a5a5a"})}grid(G,0,0,W,H)}
    if(sol&&!["wegweiser","springer"].includes(p.mode))for(let k=0;k+1<p.sv.length;k++){if(two&&k===L0-1)continue;const WF=fb(two&&k>=L0?"#b893d6":"#f6d88a",PALE),a=P[p.sv[k]],b=P[p.sv[k+1]],dx=b[0]-a[0],dy=b[1]-a[1];if(p.mode==="randlos"&&Math.hypot(dx,dy)>1.5){const u=-Math.sign(dx)*.5,v=-Math.sign(dy)*.5;G.ln(a[0],a[1],a[0]+u,a[1]+v,.13,WF);G.ln(b[0],b[1],b[0]-u,b[1]-v,.13,WF)}else G.ln(a[0],a[1],b[0],b[1],.13,WF)}
    for(const[a,b]of p.wall||[]){const[x,y]=P[a],[u,w]=P[b],mx=(x+u)/2,my=(y+w)/2;x===u?G.ln(mx-.5,my,mx+.5,my,.16,fb(RO,INK)):G.ln(mx,my-.5,mx,my+.5,.16,fb(RO,INK))}
    P.forEach(([x,y],c)=>{const k=at[c],end=k===0||k===p.sv.length-1&&!p.loop||two&&(k===L0-1||k===L0),gv=giv.has(k),d=p.arr&&p.arr[c]!=null?p.arr[c]:null;
      if(two&&(BUNT||k>=L0)&&(gv||sol))G.re(x-.42,y-.42,.84,.84,{f:k>=L0?fb(VIL,PALE):GOL});
      if(end&&gv)p.arr?G.ci(x+.12,y+.12,.31,{s:INK,w:.035}):G.ci(x,y,.42,{s:INK,w:.035});
      if(d!=null){const[a,b]=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]][d],l=Math.hypot(a,b);arrow(G,x-.27-a/l*.03,y-.27-b/l*.03,Math.atan2(b,a),.15,fb(BL,"#444444"),.045)}
      if(gv||sol){const t=String(lab(k));p.arr?G.tx(x+.12,y+.12,t,.42,{b:gv}):G.tx(x,y,t,t.length>2?.42:.52,{m:gv})}})}},
kakurasu:{n:"Gewichte",c:8,li:()=>.75,
  sz:v=>v==="stapel"?all4([4,4],[5,5],[6,6],[7,7]):all4([5,5],[6,6],[8,8],[10,10]),foot:(v,s)=>[s[0]+(v==="farben"?2.7:1.9),s[1]+(v==="farben"?2.7:1.9)],
  gen:(v,s,lv,r)=>eng("kakurasu").gen(v,s,lv,r),
  ziel:$t("Setze Gewichte, bis jede Summe stimmt."),
  schritte:[[$t("Gewichte setzen"),$t("Fülle Felder aus. Jedes gefüllte Feld ist ein Gewicht.")],[$t("Was es zählt"),$t("In seiner Zeile zählt es so viel wie die Zahl oben in seiner Spalte, in seiner Spalte so viel wie die Zahl links in seiner Zeile.")],[$t("Summen"),$t("Im Kreis rechts und unten steht, wie viel zusammenkommen muss.")]],
  draw(G,p,sol){const[w,h]=p.size,o=.75,sg=x=>x<0?"−"+-x:String(x),two=p.mode==="farben";G.at(o,o,()=>{
      for(const c of p.mul||[]){const x=c%w,y=c/w|0;G.re(x,y,1,1,{f:fb(GOL,PALE)});G.tx(x+.93,y+.2,"×2",.26,{a:"e",b:1})}
      grid(G,0,0,w,h);
      const hint=(x,y,t,q)=>q?(G.re(x-.27,y-.27,.54,.54,{s:MID,w:.025}),sol&&G.tx(x,y,sg(t),.36,{})):(t<0&&G.re(x-.3,y-.25,.6,.5,{f:fb(ORL,PALE),r:.12}),G.tx(x,y,sg(t),.4,{c:"#444444"}));
      p.cw.forEach((t,i)=>hint(i+.5,-.4,t,p.hc&&p.hc.includes(i)));p.rw.forEach((t,j)=>hint(-.4,j+.5,t,p.hr&&p.hr.includes(j)));
      const S=(x,y,t,k)=>{const s=t==null?"?":sg(t);G.ci(x,y,.38,{f:k?fb(VIL,PALE):two?fb(GOL,WHITE):WHITE,s:INK,w:.03});G.tx(x,y,s,s.length>2?.34:.42,{b:1})};
      p.rs.forEach((t,j)=>S(w+.55,j+.5,t));p.cs.forEach((t,i)=>S(i+.5,h+.55,t));
      if(two){p.rs2.forEach((t,j)=>S(w+1.4,j+.5,t,1));p.cs2.forEach((t,i)=>S(i+.5,h+1.4,t,1))}
      if(sol)p.sol.forEach((v,c)=>{if(!v)return;const x=c%w+.5,y=(c/w|0)+.5;if(two)v===1?G.ci(x,y,.3,BUNT?{f:GO}:{s:INK,w:.07}):G.ci(x,y,.33,{f:fb(VI,"#777777")});else if(v===2){G.ci(x-.17,y,.2,{f:INK});G.ci(x+.17,y,.2,{f:INK,s:WHITE,w:.03})}else G.ci(x,y,.3,{f:INK})})})}},
bruecken:{n:"Brücken",c:7.2347,
  sz:v=>v==="ring"||v==="diag"||v==="schiffe"||v==="maut"||v==="bojen"?{k:[7,7],n:[8,8],m:[11,11],g:[14,14]}:{k:[7,7],n:[8,8],m:[11,11],g:[14,14],x:[16,22]},foot:(v,s)=>v==="ring"?[s[0]+1.14,s[1]+1.14]:[s[0]+.44,s[1]+.44], // sizes, spacing and frame as in Jo's Brücken Generator
  gen(v,s,lv,r){const B=eng("bruecken");let p=null;const make=()=>{if(v!=="classic")return B.generateV(v,s[0],s[1],lv);const q=B.HashiCore.generate(s[0],s[1],lv,(Math.random()*2**32)>>>0);return q};
    for(let k=0;k<6&&!p;k++){try{p=make()}catch(e){}}if(!p)return null;
    if(p.solution&&!p.lines)p={...p,mode:"classic"};return paperBridges(B,p)},
  ziel:$t("Verbinde alle Inseln."),
  schritte:[[$t("Zählen"),$t("Die Zahl auf einer Insel sagt, wie viele Brücken dort enden.")],[$t("Bauen"),$t("Brücken laufen waagerecht oder senkrecht, höchstens zwei zwischen zwei Inseln.")],[$t("Verbinden"),$t("Brücken kreuzen sich nicht, und am Ende hängen alle Inseln zusammen.")]],
  draw(G,p,sol){const W=p.w,H=p.h;const R=p.mode==="ring",e=R?1.07:.72;G.re(R?.35:0,R?.35:0,W+.44,H+.44,{s:INK,w:.0415});G.at(e,e,()=>{const q=R?.72:0;
      for(let x=0;x<W;x++)G.ln(x,-q,x,H-1+q,.02,"#9a9a9a",[.02,.085]);for(let y=0;y<H;y++)G.ln(-q,y,W-1+q,y,.02,"#9a9a9a",[.02,.085]);
      if(R){for(let x=0;x<W;x++){G.ln(x,-.79,x,-1.06,.03,"#555555");G.ln(x,H-.21,x,H+.06,.03,"#555555")}for(let y=0;y<H;y++){G.ln(-.79,y,-1.06,y,.03,"#555555");G.ln(W-.21,y,W+.06,y,.03,"#555555")}}
      const sh=(x,y,s,P,c)=>G.po(P.map(([a,b])=>[x+a*s,y+b*s]),{f:c});
      for(const[x,y]of p.rocks||[])sh(x,y,.34,[[-1,.5],[-.75,-.35],[-.1,-.82],[.62,-.55],[1,.2],[.6,.74],[-.45,.8]],fb(ROCK,"#737373"));
      for(const[x,y]of p.buoys||[]){if(!BUNT){G.ci(x,y,.21,{f:WHITE,s:"#8b8b8b",w:.15});continue}G.ci(x,y,.31,{f:WHITE,s:INK,w:.025});for(let k=0;k<4;k++)G.po(Array.from({length:7},(_,i)=>{const a=k*Math.PI/2+Math.PI/8+i*Math.PI/24;return[x+.22*Math.cos(a),y+.22*Math.sin(a)]}),{s:"#d8392b",w:.155,open:1});G.ci(x,y,.135,{f:WHITE,s:INK,w:.025})}
      for(const[x,y,n]of p.toll||[]){sh(x,y,.44,[[0,-1],[1,0],[0,1],[-1,0]],fb("#f8d67c","#dcdcdc"));G.tx(x,y,String(n),.42,{b:1})}
      for(const[x,y]of p.ships||[]){sh(x,y,1,[[-.38,.1],[.4,.1],[.27,.33],[-.25,.33]],fb(SHIP,"#5a5a5a"));sh(x,y,1,[[.03,-.38],[.03,.04],[.32,.04]],fb("#e0912f",SOFT));sh(x,y,1,[[-.04,-.28],[-.04,.04],[-.26,.04]],fb("#f3c668",SOFT))}
      if(sol)G.clip(R?-1.07:-.7,R?-1.07:-.7,W+(R?1.14:.4),H+(R?1.14:.4),()=>{for(const l of p.lines)for(const q of l.seg){let[x1,y1,x2,y2]=q;const D=Math.hypot(l.dx,l.dy),nx=-l.dy/D,ny=l.dx/D;for(const k of({1:[0],2:[-.13,.13],3:[-.2,0,.2]})[l.v])G.ln(x1+nx*k,y1+ny*k,x2+nx*k,y2+ny*k,.05,INK)}});
      p.islands.forEach((a,i)=>{const cs=p.cells[i],[x,y]=cs[0],[u,w]=cs[cs.length-1],n=p.hid&&p.hid.includes(i)?"?":String(a[2]),f=p.col?p.col[i]?fb(VIL,"#d2d2d2"):fb(GOL,WHITE):WHITE;
        cs.length>1?G.re(x-.43,y-.43,u-x+.86,w-y+.86,{f,s:INK,w:.038,r:.43}):G.ci(x,y,.43,{f,s:INK,w:.038});G.tx((x+u)/2,(y+w)/2,n,n.length>1&&cs.length<2?.54:.64,{})})})}},
slitherlink:{n:"Rundweg",c:7.4,
  sz:v=>v==="waben"?{k:[5,6],m:[7,8],g:[8,11]}:v==="fliesen"?{k:[3,4],m:[4,4],g:[4,6]}:v==="two"?{k:[6,6],m:[8,8],g:[10,12]}:all4([6,6],[8,8],[10,12],[14,18]),
  foot(v,s){const g=eng("slitherlink").board({mode:v,size:s,big:[],an:[]}),k=slK(v);return[g.W*k+.2,g.H*k+.2]},
  gen:(v,s,lv,r)=>eng("slitherlink").generate(v,s,lv,r,s[0]*s[1]>150?5000:3000),
  ziel:$t("Ein Weg, der wieder am Anfang ankommt."),
  schritte:[[$t("Ein Weg"),$t("Zeichne einen einzigen geschlossenen Weg von Punkt zu Punkt.")],[$t("Keine Kreuzung"),$t("Er kreuzt und verzweigt sich nirgends.")],[$t("Zahlen"),$t("Eine Zahl sagt, an wie vielen Seiten ihres Feldes der Weg entlangläuft. Bei Feldern ohne Zahl ist das offen.")]],
  draw(G,p,sol){const g=eng("slitherlink").board(p),k=slK(p.mode),X=v=>v*k+.1,V=g.V.map(([x,y])=>[X(x),X(y)]);
    const ln=(e,w,c,d)=>{const[a,b]=g.E[e];G.ln(V[a][0],V[a][1],V[b][0],V[b][1],w,c,d)};
    g.E.forEach((_,e)=>ln(e,.02,"#d0d0d0"));
    for(const e of p.off||[]){ln(e,.09,fb(RO,INK),[.1,.09]);}
    if(sol)p.sv.forEach((v,e)=>v&&ln(e,.12,INK));
    V.forEach(([x,y])=>G.ci(x,y,.055,{f:INK}));
    for(const v of p.must||[])G.ci(V[v][0],V[v][1],.17,{f:fb("#f8d67c",WHITE),s:INK,w:.05});
    for(const[v,t]of p.beads||[])G.ci(V[v][0],V[v][1],.17,{f:t==="w"?INK:WHITE,s:INK,w:.05}); // w = straight on = filled, as in the game
    p.cl.forEach((n,c)=>{if(n!=null)G.tx(X(g.C[c].x),X(g.C[c].y),String(n),.58,{m:1})});
    for(const[c,t]of p.an||[]){const x=X(g.C[c].x),y=X(g.C[c].y);if(t==="s"){for(const[a,b]of[[-.13,-.06],[.02,-.13],[.15,-.03],[-.05,.07],[.1,.08]])G.ci(x+a,y+b,.12,{f:WHITE,s:INK,w:.03});for(const[a,b]of[[-.13,-.06],[.02,-.13],[.15,-.03],[-.05,.07],[.1,.08],[0,0]])G.ci(x+a,y+b,.1,{f:fb(WOLLE,WHITE)});G.ci(x-.25,y-.06,.09,{f:fb(GESICHT,INK)});G.ln(x-.06,y+.17,x-.06,y+.3,.04,fb(GESICHT,INK));G.ln(x+.1,y+.17,x+.1,y+.3,.04,fb(GESICHT,INK))}
      else G.po([[x-.27,y-.28],[x-.12,y-.13],[x+.12,y-.13],[x+.27,y-.28],[x+.25,y+.04],[x+.06,y+.3],[x-.06,y+.3],[x-.25,y+.04]],{f:fb(WOLF,"#4a4a4a")}),BUNT&&[-1,1].forEach(k=>G.ci(x+k*.1,y,.035,{f:"#ffe08a"}))}}},
senro:{n:"Gleise",c:7.8,li:()=>.7,
  sz:v=>all4([6,6],[8,8],[9,11],[11,14]),foot:(v,s)=>[s[0]+1.4,s[1]+1.4],
  gen:(v,s,lv,r)=>eng("senro").generate(v,s,lv,r,9000),
  ziel:$t("Verlege das Gleis von A nach B."),
  schritte:[[$t("Gleis verlegen"),$t("Ein durchgehendes Gleis führt von A nach B, geradeaus oder in Kurven. Es kreuzt und verzweigt sich nicht.")],[$t("Zahlen am Rand"),$t("Sie sagen, auf wie vielen Feldern der Zeile oder Spalte ein Gleis liegt. A und B zählen mit.")],[$t("Anfangen"),$t("Einige Gleisstücke sind schon verlegt.")]],
  draw(G,p,sol){const W=p.w,H=p.h,DX=[0,1,0,-1],DY=[-1,0,1,0];G.at(.7,.7,()=>{
      grid(G,0,0,W,H);p.cols.forEach((n,x)=>G.tx(x+.5,-.36,n==null?"?":String(n),.46,{b:1}));p.rows.forEach((n,y)=>G.tx(-.36,y+.5,n==null?"?":String(n),.46,{b:1}));
      const tr=(c,m,k)=>{if(!m)return;const x=c%W+.5,y=(c/W|0)+.5,ds=[0,1,2,3].filter(d=>m>>d&1),rail=(P)=>{G.po(P,{s:k,w:.3,open:1});G.po(P,{s:WHITE,w:.19,open:1});for(let t=1;t<P.length;t+=2){const[a,b]=P[t-1],[u,w]=P[t],l=Math.hypot(u-a,w-b)||1,nx=-(w-b)/l*.2,ny=(u-a)/l*.2;G.ln(u-nx,w-ny,u+nx,w+ny,.05,k)}},pt=(d,q)=>[x+DX[d]*q,y+DY[d]*q],curve=(a,b)=>{const P=[];for(let i=0;i<=8;i++){const t=i/8,u=1-t,A=pt(a,.5),B=pt(b,.5);P.push([u*u*A[0]+2*u*t*x+t*t*B[0],u*u*A[1]+2*u*t*y+t*t*B[1]])}return P};
          if(ds.length===1)rail([0,1,2,3].map(i=>pt(ds[0],.5-i*.13)));else if(ds.length===2)rail(curve(ds[0],ds[1]));else if(ds.length===3){for(let i=0;i<3;i++)for(let j=i+1;j<3;j++)if((ds[j]-ds[i])%2||1)rail(curve(ds[i],ds[j]))}else{rail(curve(1,3));rail(curve(0,2))}};
      for(const c in p.sp)if(p.sp[c].t==="sw")G.re(c%W+.06,(c/W|0)+.06,.88,.88,{s:INK,w:.03,d:[.12,.09]});
      p.sv.forEach((m,c)=>{if(sol&&m)tr(c,m,p.giv[c]!=null?INK:"#4d4d4d");else if(p.giv[c]!=null)tr(c,p.giv[c],INK)});
      for(const c in p.sp){const s=p.sp[c],x=c%W+.5,y=(c/W|0)+.5;
        if(s.t==="end"){G.re(x-.3,y-.3,.6,.6,{f:s.l?fb(VI,"#9a9a9a"):fb("#b97f10",INK),r:.1});G.tx(x,y,s.s,.44,{b:1,c:WHITE})}
        else if(s.t==="st"){G.ci(x,y,.31,{f:fb(GOL,WHITE),s:INK,w:.05});G.tx(x,y,String(s.s),String(s.s).length>1?.34:.42,{b:1})}
        else if(s.t==="tun"){G.po([[x-.33,y+.33],[x-.33,y-.02],[x-.24,y-.24],[x,y-.34],[x+.24,y-.24],[x+.33,y-.02],[x+.33,y+.33]],{f:fb([BL,VI,GR,RO][s.i%4],INK)});G.tx(x,y+.06,String(s.i+1),.38,{b:1,c:WHITE})}
        else if(s.t==="x"&&!sol)tr(+c,15,INK)}})}},
schiffe:{n:"Schiffe",c:7.4,li:v=>v==="colors"?1.8:1,
  sz:v=>v==="tetris"||v==="ring"||v==="secret"||v==="flow"||v==="colors"?{k:0,m:1}:{k:0,m:1,g:2},
  foot(v,s){const z=FLEETS[s][0];return[z+(v==="colors"?1.8:1),z+1+(v==="colors"?.8:0)+(v==="secret"?.3:FLEET_H(v,s))]},
  gen(v,s,lv){const[z,f]=FLEETS[s];let p=null;for(let k=0;k<4;k++){p=eng("schiffe").makePuzzle(z,f,{leicht:"Leicht",mittel:"Mittel",schwer:"Schwer"}[lv],v==="classic"?undefined:v);if(p&&p.uniq)break}if(!p||!p.uniq)return null;
    return{mode:v,z,s,S:[...p.S],T:[...p.T],R:p.R,C:p.C,giv:[...p.giv],rf:[...p.rf||[]],son:[...p.son||[]],arw:[...p.arw||[]],hr:p.hr,hc:p.hc,r2:p.r2,c2:p.c2,shp:p.shp,fl:p.fl||f,mx:p.mx||f[0]}},
  ziel:$t("Finde die versteckte Flotte."),
  schritte:[[$t("Zahlen am Rand"),$t("Sie sagen, wie viele Schiffsfelder in jeder Zeile und Spalte liegen.")],[$t("Abstand"),$t("Schiffe liegen gerade und berühren sich nicht, auch nicht schräg.")],[$t("Flotte"),$t("Unter dem Spielfeld siehst du, welche Schiffe versteckt sind.")],[$t("Hinweise"),$t("Rund ist ein Ende, eckig ein Mittelstück, ein Kreis ein einzelnes Boot.")]],
  draw(G,p,sol){const z=p.z,two=p.mode==="colors",o=two?1.8:1,oy=two?1.8:1;G.at(o,oy,()=>{
      for(const i of p.rf)G.po([[-1,.5],[-.75,-.35],[-.1,-.82],[.62,-.55],[1,.2],[.6,.74],[-.45,.8]].map(([a,b])=>[i%z+.5+a*.33,(i/z|0)+.5+b*.33]),{f:fb(ROCK,"#737373")});
      const pc=(i,c)=>{const x=i%z,y=i/z|0,t=p.T[i];piece(G,x,y,t,c)},g=new Set(p.giv);
      for(let i=0;i<z*z;i++)if(p.S[i]&&(sol||g.has(i)))pc(i,p.S[i]===2?fb(VI,"#9a9a9a"):two?fb(GO,INK):fb(SHIP,INK));
      for(const[i,n]of p.son){const x=i%z+.5,y=(i/z|0)+.5;G.ci(x,y,.36,BUNT?{f:BLL}:{s:MID,w:.03});G.tx(x,y,String(n),.44,{b:1})}
      for(const[i,d]of p.arw)arrow(G,i%z+.5,(i/z|0)+.5,(d-1)*Math.PI/2,.26,fb("#d9772e","#555555"),.07);
      grid(G,0,0,z,z);
      const N=(x,y,t,h,k)=>{if(k||two&&BUNT)G.re(x-.32,y-.32,.64,.64,{f:k?fb(VIL,"#d2d2d2"):GOL,r:.1});G.tx(x,y,h?"?":String(t),.46,{b:1})};
      p.R.forEach((t,j)=>N(-.45,j+.5,t-(two?p.r2[j]:0),p.hr&&p.hr[j]));p.C.forEach((t,i)=>N(i+.5,-.45,t-(two?p.c2[i]:0),p.hc&&p.hc[i]));
      if(two){p.r2.forEach((t,j)=>N(-1.3,j+.5,t,0,1));p.c2.forEach((t,i)=>N(i+.5,-1.3,t,0,1))}
      fleet(G,p,z+.4)})}},
hanjie:{n:"Nonogramm",c:4.9,li:(v,s)=>v==="mosaik"?0:SPIELE.hanjie.foot(v,s)[0]-s,
  sz:v=>v==="mosaik"?all4(7,10,15,20):all4(7,10,15,20),foot:(v,s)=>v==="mosaik"?[s,s]:({7:[9.6,9.9],10:[13.4,13.7],15:[19.2,19.7],20:[25.4,25.9]})[s],
  gen(v,s,lv,r,seen){const z={7:"klein",10:"mittel",15:"gross",20:"mega"}[s];// The seed of a job is a multiple of 1212 plus 101 for every puzzle before it on the page: make those first and avoid their motifs
    const n=Math.floor(r%1212/101),av=(seen||[]).slice(),one=r=>{for(let k=0;k<40;k++){const p=eng("hanjie").generate(v,z,lv,rngOf(r+k*977),av);if(!p)return null;if(v==="mosaik")return p;const[w,h]=this.foot(v,s),[a,b]=clueRoom(p);if(a<=w-s+.01&&b<=h-s+.01){delete p.L;return p}}return null};
    for(let i=n;i>0;i--){const q=one(r-101*i);if(q&&q.id!=null)av.push(q.id)}return one(r)},
  ziel:$t("Male Felder aus, bis ein Bild entsteht."),
  schritte:[[$t("Zahlen lesen"),$t("Sie sagen der Reihe nach, wie lang die ausgemalten Blöcke in der Zeile oder Spalte sind.")],[$t("Ein Block"),$t("Eine 3 steht für drei ausgemalte Felder nebeneinander.")],[$t("Lücke"),$t("Zwischen zwei Blöcken liegt mindestens ein leeres Feld.")]],
  draw(G,p,sol,v,s){const w=p.w,h=p.h,mo=p.mode==="mosaik",f=mo?[w,h]:SPIELE.hanjie.foot(p.mode,w),ox=f[0]-w,oy=f[1]-h,hc=k=>fb(HC[p.pal[k-1]],HG[k-1]),col=k=>p.k>1?hc(k):sol?"#3a3a3a":INK;G.at(ox,oy,()=>{
      if(!mo){for(let j=0;j<h;j++)if(j%2)G.re(-ox,j,ox,1,{f:"#f1f1f1"});for(let i=0;i<w;i++)if(i%2)G.re(i,-oy,1,oy,{f:"#f1f1f1"})}
      if(sol)p.v.forEach((k,i)=>k&&G.re(i%w,i/w|0,1,1,{f:mo?fb("#f6d88a","#c9c9c9"):col(k)}));
      grid(G,0,0,w,h,{w:.03});for(let i=5;i<w;i+=5)G.ln(i,0,i,h,.07,INK);for(let j=5;j<h;j+=5)G.ln(0,j,w,j,.07,INK);G.re(0,0,w,h,{s:INK,w:.09});
      if(mo){p.mos.forEach((n,i)=>n!=null&&G.tx(i%w+.5,(i/w|0)+.5,String(n),.64,{b:1}));return}
      const cl=p.free?p.cl.map(c=>c.slice().sort((a,b)=>b[0]-a[0])):p.cl;
      cl.forEach((c,k)=>{const L=c.length?c:[[0,1]];if(k<h){let x=-.28;for(let q=L.length-1;q>=0;q--){const t=L[q][0]||(c.length?"?":"0"),wd=String(t).length>1?.92:.62;num(x-wd/2+.1,k+.5,String(t),L[q][1]);x-=wd}}
        else L.slice().reverse().forEach((a,q)=>num(k-h+.5,-.48-q*.84,String(a[0]||(c.length?"?":"0")),a[1]))});
      function num(x,y,t,k){if(p.k>1){const W=t.length>1?.86:.58,dk=BUNT?HD.has(p.pal[k-1]):k%2;G.re(x-W/2,y-.38,W,.76,{f:hc(k),s:k>2?INK:dk?0:MID,w:k>2?.09:.03,r:k===2||k===4?.38:.04});G.tx(x,y,t,.6,{b:1,c:dk?WHITE:INK})}else G.tx(x,y,t,.66,{b:1})}})}},
akari:{n:"Lampen",c:7.5,
  sz:v=>v==="waben"?{k:[5,6],m:[7,8],g:[8,11]}:all4([6,6],[8,8],[9,12],[12,16]),foot(v,s){const g=eng("akari").grid({mode:v,size:s});return[g.W,g.H]},
  gen:(v,s,lv,r)=>eng("akari").gen(v,s,lv,r),
  ziel:$t("Mach jedes freie Feld hell."),
  schritte:[[$t("Licht"),$t("Eine Lampe leuchtet waagerecht und senkrecht bis zur nächsten Mauer.")],[$t("Nicht blenden"),$t("Keine Lampe darf eine andere anleuchten.")],[$t("Zahlen"),$t("Sie sagen, wie viele Lampen direkt an der Mauer stehen. Mauern ohne Zahl verraten nichts.")]],
  draw(G,p,sol){const g=eng("akari").grid(p),S=new Set(p.walls),D="#4a4a4a";
    if(g.hex)g.P.forEach(([x,y],c)=>G.po(hexPts(x,y,1/S3),{f:S.has(c)?D:WHITE,s:S.has(c)?D:"#8b8b8b",w:.03}));else{p.walls.forEach(c=>G.re(c%g.w,c/g.w|0,1,1,{f:D}));grid(G,0,0,g.w,g.h)}
    if(p.mode==="randlos")for(let i=0;i<g.w;i++){} 
    for(const[c,n]of p.nums)G.tx(g.P[c][0],g.P[c][1],String(n),.56,{b:1,c:WHITE});
    for(const c of p.moon||[])moon(G,g.P[c][0]-.03,g.P[c][1],.25,fb(VI,"#8b8b8b"));for(const c of p.dbl||[])G.ci(g.P[c][0],g.P[c][1],.28,{s:fb(BL,INK),w:.07});
    const di=(x,y,r,k)=>G.po([[x,y-r],[x+r,y],[x,y+r],[x-r,y]],{f:k===4?fb(VI,"#8b8b8b"):fb("#f2c04a",WHITE),s:INK,w:.04}),L=new Map(sol?p.sol:[]);
    for(const[c,k]of p.dot||[])L.has(c)?0:di(g.P[c][0],g.P[c][1],.2,k);
    if(sol)for(const[c,k]of p.sol){const[x,y]=g.P[c];for(let a=0;a<8;a++){const t=a*Math.PI/4;G.ln(x+.27*Math.cos(t),y+.27*Math.sin(t),x+.38*Math.cos(t),y+.38*Math.sin(t),.05,INK)}G.ci(x,y,.2,{f:k===4?fb(VI,"#8b8b8b"):p.mode==="zwei"?fb("#f2c04a",WHITE):fb("#f2c04a",INK),s:INK,w:.05})}}},
tentai:{n:"Galaxien",c:7.5,
  sz:v=>v==="waben"?{k:[5,6],m:[7,8]}:all4([6,6],[8,8],[9,11],[11,14]),foot(v,s){return v==="waben"?[s[0]+.5,(s[1]-1)*S3/2+2/S3]:s},
  gen:(v,s,lv,r)=>eng("tentai").gen(v,s,lv,r),
  ziel:$t("Teile das Feld in Galaxien auf."),
  schritte:[[$t("Grenzen ziehen"),$t("Zeichne Grenzen auf den Linien ein, bis das ganze Feld aufgeteilt ist.")],[$t("Ein Stern"),$t("Jede Galaxie ist ein zusammenhängendes Stück mit genau einem Stern in der Mitte.")],[$t("Auf den Kopf"),$t("Dreht man eine Galaxie um ihren Stern auf den Kopf, sieht sie genauso aus.")]],
  draw(G,p,sol){const w=eng("tentai").view(p),B=w.B,C=B.C,ed=(i,k)=>[C[i].v[k],C[i].v[(k+1)%C[i].v.length]],near=(a,b)=>Math.abs(a-b)<.01;
    if(sol&&p.mode!=="farbe"){const sh=["#ffffff","#ededed","#dadada","#f6f6f6"],nb=p.stars.map(()=>new Set());p.sol.forEach((s,i)=>B.nb[i].forEach(u=>p.sol[u]!==s&&nb[s].add(p.sol[u])));const cc=[];p.stars.forEach((_,s)=>{let c=0;while([...nb[s]].some(t=>cc[t]===c))c++;cc[s]=c});C.forEach((c,i)=>G.po(c.v,{f:BUNT?TINT[cc[p.sol[i]]%5]:sh[cc[p.sol[i]]%4]}))}
    if(p.holes)for(const h of p.holes)G.re(h%p.size[0],h/p.size[0]|0,1,1,{f:fb("#3a2f63","#3a3a3a")});
    C.forEach(c=>G.po(c.v,{s:sol?"#cfcfcf":"#a5a5a5",w:.025}));
    const wall=new Set((p.wall||[]).map(([a,b])=>a+","+b));
    C.forEach((c,i)=>c.v.forEach((a,k)=>{const b=c.v[(k+1)%c.v.length],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,j=B.nb[i].find(u=>near((C[u].x+c.x)/2,mx)&&near((C[u].y+c.y)/2,my));
      if(j===undefined)G.ln(a[0],a[1],b[0],b[1],.07,INK);else if(j>i){if(wall.has(i+","+j)){for(let q=0;q<5;q++){const t=.1+q*.2;G.ci(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,.075,{f:fb("#80573a","#555555")})}}if(sol&&p.sol[i]!==p.sol[j])G.ln(a[0],a[1],b[0],b[1],.075,INK)}}));
    for(const[a,b]of p.link||[])G.ln(C[a].x,C[a].y,C[b].x,C[b].y,.1,fb(BL,"#777777")),G.ci(C[a].x,C[a].y,.12,{f:fb(BL,"#777777")}),G.ci(C[b].x,C[b].y,.12,{f:fb(BL,"#777777")});
    for(const c of p.pl||[]){const{x,y}=C[c];G.ln(x-.28,y+.1,x+.28,y-.1,.05,INK);G.ci(x,y,.16,{f:fb("#8fb7e0",WHITE),s:INK,w:.045})}
    const FS=BUNT?[[GO],[BL],[RO],[GR]]:[[WHITE],["#a9a9a9"],[INK],[WHITE]];
    p.stars.forEach(([x,y,ax],s)=>{if(ax!=null){const[a,b]=[[0,1],[1,0],[.7,.7],[.7,-.7]][ax];G.ln(x-a*.36,y-b*.36,x+a*.36,y+b*.36,.05,INK)}
      if(p.cnt&&p.cnt[s]){G.ci(x,y,.29,{f:WHITE,s:INK,w:.045});G.tx(x,y,String(p.cnt[s]),p.cnt[s]>9?.32:.38,{b:1})}
      else if(p.col){const k=p.col[s];k===3?(G.po(star(x,y,.27),{f:FS[3][0],s:INK,w:.04}),G.ci(x,y,.06,{f:INK})):G.po(star(x,y,.27),{f:FS[k][0],s:INK,w:.04})}
      else G.po(star(x,y,.23),{f:fb(GO,ax!=null?WHITE:INK),s:INK,w:.04})})}},
kagami:{n:"Spiegel",c:8,li:v=>v==="randlos"?0:.85,
  sz:v=>v==="waben"?{k:[4,5],m:[6,7],g:[7,10]}:v==="raeume"?{k:[5,5],m:[7,7]}:all4([5,5],[7,7],[8,10],[10,13]),foot(v,s){const g=eng("kagami").board({mode:v,size:s}),e=v==="randlos"?0:1.7;return[g.W+e,g.H+e]},
  gen(v,s,lv,r){return eng("kagami").generate(v,s,lv,r,{ms:9000})},
  ziel:$t("Lenke das Licht von der Lampe zur Flagge."),
  schritte:[[$t("Licht"),$t("Es läuft von der Lampe geradeaus. An einem Spiegel biegt es im rechten Winkel ab.")],[$t("Spiegel"),$t("Zeichne sie schräg in die Kreise, wie / oder wie \\. Kommt das Licht nie vorbei, bleibt der Kreis leer.")],[$t("Ziel"),$t("Das Licht trifft jeden Brillanten und kommt bei der Flagge heraus.")]],
  draw(G,p,sol){const K=eng("kagami"),g=K.board(p),o=g.wrap?0:.85,dir=d=>g.hex?[Math.cos(d*Math.PI/3),Math.sin(d*Math.PI/3)]:[[1,0],[0,1],[-1,0],[0,-1]][d],fix=new Map(p.fix||[]),spl=new Set(p.spl||[]);G.at(o,o,()=>{
      if(g.hex)g.P.forEach(([x,y])=>G.po(hexPts(x,y,1/S3),{s:"#9a9a9a",w:.025}));else grid(G,0,0,g.w,g.h);
      if(p.room){p.room.forEach((r,c)=>{const x=c%g.w,y=c/g.w|0;if(x<g.w-1&&p.room[c+1]!==r)G.ln(x+1,y,x+1,y+1,.08,INK);if(y<g.h-1&&p.room[c+g.w]!==r)G.ln(x,y+1,x+1,y+1,.08,INK)})}
      const at=K.cellAt(p,g,p.sv),lit=new Set();if(sol)for(const b of K.light(p,g,at))for(const[c]of b.S)lit.add(c);
      if(sol){for(const b of K.light(p,g,at))for(const[c,i,u]of b.S){const[x,y]=g.P[c],w=g.hex?.5:.5,col=b.col?fb("#b893d6","#c9c9c9"):fb("#f0bf4c","#a5a5a5");if(i>=0){const[a,e]=dir(i);G.ln(x-a*w,y-e*w,x,y,.09,col)}if(u>=0){const[a,e]=dir(u);G.ln(x,y,x+a*w,y+e*w,.09,col)}}}
      const mir=(c,k,half)=>{const[x,y]=g.P[c],a=g.hex?k*Math.PI/3:k?Math.PI/4:-Math.PI/4,r=.36;G.ln(x-r*Math.cos(a),y-r*Math.sin(a),x+r*Math.cos(a),y+r*Math.sin(a),.09,INK,half?[.14,.1]:null)};
      for(const c of[...(p.mir||[]),...spl])if(!fix.has(c)){const[x,y]=g.P[c];if(!sol||!lit.has(c))G.ci(x,y,.33,{s:INK,w:.03,d:spl.has(c)?[.1,.08]:null})}
      for(let c=0;c<g.n;c++){const k=at(c);if(k>=0&&(fix.has(c)||sol&&(lit.has(c)||!(p.mir||[]).includes(c))))mir(c,k,spl.has(c))}
      let q=0;for(const[c,k]of p.cry||[]){const[x,y]=g.P[c],r=.24;G.po([[x-r*.6,y-r],[x+r*.6,y-r],[x+r,y-r*.35],[x,y+r],[x-r,y-r*.35]],{f:k?fb("#b893d6","#b5b5b5"):fb("#f8d67c",WHITE),s:INK,w:.045});if(p.order){q++;G.tx(x,y-.02,String(q),.3,{b:1})}else G.po([[x-r,y-r*.35],[x+r,y-r*.35]],{s:INK,w:.03,open:1})}
      for(const c of p.ice||[]){const[x,y]=g.P[c];for(let k=0;k<3;k++){const a=k*Math.PI/3+Math.PI/6;G.ln(x-.26*Math.cos(a),y-.26*Math.sin(a),x+.26*Math.cos(a),y+.26*Math.sin(a),.055,fb(BL,"#666666"))}}
      const zw=BUNT&&p.mode==="zwei",lamp=(x,y,a,k)=>{G.ci(x,y,.27,{f:k?fb(VI,"#b5b5b5"):fb(GO,INK),s:INK,w:.04});const c=k?fb(WHITE,INK):fb(INK,WHITE);arrow(G,x-Math.cos(a)*.03,y-Math.sin(a)*.03,a,.17,c,.06)},flag=(x,y,k)=>{G.ln(x-.16,y-.28,x-.16,y+.3,.06,INK);G.po([[x-.13,y-.28],[x+.26,y-.12],[x-.13,y+.05]],{f:k?fb(VI,"#b5b5b5"):zw?GO:fb(RO,INK),s:INK,w:.03})};
      p.lamps.forEach((l,i)=>{const[a,b]=dir(l.d),z=g.wrap?0:-.93,x=g.P[l.c][0]+a*z,y=g.P[l.c][1]+b*z;p.room?G.tx(x,y,LET[i],.44,{b:1}):lamp(x,y,Math.atan2(b,a),l.col)});
      p.goals.forEach((l,i)=>{const[a,b]=dir(l.d),z=g.wrap?0:.93,x=g.P[l.c][0]+a*z,y=g.P[l.c][1]+b*z;p.room?G.tx(x,y,LET[i],.44,{b:1}):flag(x,y,l.col)});
      if(p.rand){p.rand[0].forEach((n,x)=>G.tx(x+.5,-.4,String(n),.42,{b:1}));p.rand[1].forEach((n,y)=>G.tx(-.4,y+.5,String(n),.42,{b:1}))}
      if(p.mode==="setzen")G.tx(-.8,-.55,p.k+"×",.42,{b:1,a:"s"}),G.ln(-.02,-.42,.28,-.72,.08,INK)})}},
denki:{n:"Schaltkreis",c:9.8,
  sz:v=>all4([4,4],[5,6],[6,8],[7,10]),foot:(v,s)=>[s[0]*1.35+(v==="ring"?1.3:.1),s[1]*1.35-.12+(v==="zaehl"?.5:0)],
  gen:(v,s,lv,r)=>eng("denki").generate(v,s,lv,r),
  ziel:$t("Stell die Schalter richtig."),
  schritte:[[$t("Schalter"),$t("Strom fließt von unten nach oben. Schreibe in jeden Schalter 1 für an oder 0 für aus.")],[$t("Bausteine"),$t("UND gibt Strom weiter, wenn beide Leitungen darunter Strom führen, ODER, wenn mindestens eine Strom führt.")],[$t("Punkte"),$t("Ein voller Punkt am Baustein heißt: Hier kommt Strom heraus. Ein leerer: Hier kommt keiner.")]],
  draw(G,p,sol){const k=1.35,[n,h]=p.size,oy=p.mode==="zaehl"?.5:0,X=q=>q.x*k+k/2+(p.mode==="ring"?.35:.05),Y=q=>oy+.4+(h-1-q.r)*k+.42;
    const pair=new Map();(p.pairs||[]).forEach(([a,b],i)=>{pair.set(a,LET[i]);pair.set(b,LET[i])});
    p.N.forEach((q,i)=>{if(q.k==="S")return;for(const[s,j,v]of[[-1,q.a,q.ia],[1,q.b,q.ib]]){const a=p.N[j],x1=X(q)+s*.24,y1=Y(q)+.3;let x2=X(a),y2=Y(a)-.36;const on=sol&&p.sv[j];const w=on?.09:.035,c=on?fb("#d99a14",INK):"#777777";
        if(Math.abs(q.x-a.x)>1){const e=q.x<a.x?-1:1,WW=n*k+1.22,b=e<0?.08:WW;G.ln(x1,y1,b,(y1+y2)/2-.05,w,c);G.ln(e<0?WW:.08,(y1+y2)/2-.05,x2,y2,w,c)}else G.ln(x1,y1,x2,y2,w,c);
        if(v){const t=.45;G.ci(x1+(Math.abs(q.x-a.x)>1?-Math.sign(a.x-q.x)*.18:(x2-x1)*t),y1+(y2-y1)*(Math.abs(q.x-a.x)>1?.3:t),.1,{f:INK,s:WHITE,w:.04})}}});
    p.N.forEach((q,i)=>{const x=X(q),y=Y(q);if(q.k==="S"){G.ci(x,y,.36,{f:WHITE,s:INK,w:.045});if(sol)G.tx(x,y,String(p.sv[i]),.42,{b:1});if(pair.has(i)){G.ci(x+.34,y-.3,.2,{f:INK});G.tx(x+.34,y-.3,pair.get(i),.28,{b:1,c:WHITE})}}
      else{G.re(x-.45,y-.28,.9,.56,{f:sol&&p.bad===i?fb("#f3b8ae","#c9c9c9"):BUNT?{A:BLL,O:GRL,X:ORL}[q.open&&!sol?"":q.k]||WHITE:WHITE,s:INK,w:.045,r:.1});if(!q.open||sol)baustein(G,x,y,{A:"UND",O:"ODER",X:"NUR 1"}[q.k],q.k==="A"?.31:q.k==="O"?.27:.25,.84);if(q.lamp)G.ci(x+.45,y-.28,.15,{f:q.t?fb("#f2b01e",INK):WHITE,s:INK,w:.035})}});
    if(p.sum!=null)G.tx(.1,.2,$t("Schalter an: {n}",{n:p.sum}),.34,{a:"s",b:1})}},
takuzu:{n:"Binär",c:7.8,li:v=>v==="wechsel"?.8:0,
  sz:v=>v==="waben"?{k:3,m:4,g:5,x:6}:all4(6,8,10,12),
  foot:(v,s)=>v==="waben"?[2*s-1,(s-1)*S3+2/S3]:v==="wechsel"?[s+.8,s+.8]:[s,s],
  gen:(v,s,lv,r)=>eng("takuzu").gen(v,s,lv,r),
  ziel:$t("Fülle das Raster mit 0 und 1."),
  schritte:[[$t("Nie drei gleiche"),$t("Nie stehen drei gleiche Zahlen direkt nebeneinander oder untereinander.")],[$t("Gleich viele"),$t("In jeder Zeile und in jeder Spalte gibt es gleich viele Nullen und Einsen.")],[$t("Keine doppelten Reihen"),$t("Keine zwei Zeilen sind gleich, und keine zwei Spalten sind gleich.")]],
  draw(G,p,sol){const n=p.n,F=eng("takuzu").fr(p.mode,n),hx=p.mode==="waben",o=p.mode==="wechsel"?.8:0,P=F.C.map(c=>hx?[c.x+.5,c.y*S3/2+1/S3]:[o+c.x+.5,o+c.y+.5]),Z=fb(BL,"#555555"),mitte=(a,b)=>[(P[a][0]+P[b][0])/2,(P[a][1]+P[b][1])/2],
      zeichen=(x,y,e)=>{G.ci(x,y,.17,{f:WHITE,s:Z,w:.03});for(const d of[-.045,.045])G.ln(x-.085,y+d,x+.085,y+d,.035,Z);if(!e)G.ln(x-.055,y+.11,x+.055,y-.11,.035,Z)},marke=(x,y,t,z,w)=>{w=w||TW(t,z,"B")+.18;G.re(x-w/2,y-z*.66,w,z*1.32,{f:WHITE,s:Z,w:.03,r:z*.5});G.tx(x,y,t,z,{b:1,c:Z})};
    if(hx)P.forEach(([x,y])=>G.po(hexPts(x,y,1/S3),{s:"#6f6f6f",w:.03}));
    else{grid(G,o,o,n,n,{frame:p.mode==="randlos"?0:.06});if(p.mode==="randlos")for(const l of[[0,0,n,0],[n,0,n,n],[0,n,n,n],[0,0,0,n]])G.ln(...l,.06,INK,[.2,.15]);
      if(p.blk)F.C.forEach((c,i)=>{const x=o+c.x,y=o+c.y;if(c.x<n-1&&p.blk[i]!==p.blk[i+1])G.ln(x+1,y,x+1,y+1,.07,INK);if(c.y<n-1&&p.blk[i]!==p.blk[i+n])G.ln(x,y+1,x+1,y+1,.07,INK)})}
    for(const q of[...(p.gat||[]),...(p.sum||[])]){const[a,b]=P[q.c[0]],[c,d]=P[q.c[q.c.length-1]];G.re(a-.44,b-.44,c-a+.88,d-b+.88,{s:Z,w:.04,r:.2})}
    P.forEach(([x,y],i)=>{const g=p.giv[i],v=p.sol[i];if(sol&&g!=null&&g!==v)G.ci(x,y,.38,{f:fb("#f3b8ae","#d4d4d4")});if(g!=null&&!(sol&&g!==v))G.tx(x,y,String(g),.58,{b:1});else if(sol)G.tx(x,y,String(v),.56,{})});
    for(const s of p.sig||[])zeichen(...mitte(s.a,s.b),s.e);
    for(const q of p.gat||[]){const[x,y]=mitte(q.c[0],q.c[1]),t={and:$t("UND"),or:$t("ODER"),xor:$t("XOR")}[q.t],w=P[q.c[0]][1]===P[q.c[1]][1];marke(x,w?y-.42:y,t,Math.min(.25,.62/TW(t,1,"B")));zeichen(...mitte(q.c[1],q.c[2]),1)}
    for(const q of p.sum||[]){const[x,y]=P[q.c[0]];marke(x-.22,y-.4,String(q.s),.32,.5)}
    if(p.chg)F.L.forEach((l,i)=>{const t=p.chg[i];if(t!=null)l.k==="r"?G.tx(.38,o+l.i+.5,String(t),.46,{b:1,c:Z}):G.tx(o+l.i+.5,.38,String(t),.46,{b:1,c:Z})})}},
bitto:{n:"Bitmuster",c:7.6,li:v=>v==="quad"?0:2,
  sz:v=>v==="doppelt"?all4(4,6,8,10):v==="quad"?all4(3,4,5,6):all4(4,6,8,12),
  foot(v,s){const L=bitMax(v,s);if(v==="quad"){const q=bitQ(s)*s;return[3*q+1.2,Math.ceil((L+1)/3)*(q+1.2)+1.55]}return[s+2,(L+1)*(v==="doppelt"?2:1.2)+.45+(s<7?2.4:1.7)+(v==="maske"||v==="zwischen"?1.45:v==="zahl"?.5:0)]},
  // z: the target; the examples leave out keys named g
  gen(v,s,lv,r){const q=eng("bitto").generate(v,["klein","mittel","gross","mega"][(v==="doppelt"?[4,6,8,10]:v==="quad"?[3,4,5,6]:[4,6,8,12]).indexOf(s)],lv,r);if(!q)return null;const{g,...o}=q;return{...o,z:g}},
  ziel:$t("Mach aus dem Startmuster das Zielmuster."),
  schritte:[[$t("Befehle"),$t("Jeder Befehl macht aus dem Muster darüber ein neues. Zeichne den Befehl in das Kästchen und trage daneben ein, was herauskommt.")],[$t("Schieben"),$t("Alles rückt im Kreis weiter: Was links hinausfällt, kommt rechts wieder herein, und umgekehrt. Schreib neben den Pfeil, um wie viele Felder. Das ist ein einziger Befehl.")],[$t("Die anderen"),$t("Spiegeln vertauscht links und rechts. Umkehren macht aus 1 eine 0 und aus 0 eine 1. Hälfte tut das nur rechts von der Mitte. Plus eins zählt die Binärzahl um eins weiter.")],[$t("Ziel##Muster"),$t("Der letzte Befehl muss genau das Ziel ergeben. Brauchst du weniger Befehle, bleiben Zeilen davor leer. Oft führen mehrere Wege zum Ziel.")]],
  draw(G,p,sol){const B=eng("bitto"),n=p.n,L=p.lim,m=p.mode,R=sol?B.rows(p,p.sol,p.s):[p.s],K=p.sol.length,cmd=i=>!sol?(p.pre?p.pre[i-1]:null):i===L?p.sol[K-1]:i<K?p.sol[i-1]:null,mu=i=>i===0?p.s:i===L?p.z:sol&&i<K?R[i]:null;
    const DU="#4a4a4a",ZI=fb(GO,DU),zelle=(x,y,w,h,v,f)=>{G.re(x,y,w,h,{f:v?f:WHITE,s:v===undefined?MID:"#555555",w:.03});if(v!==undefined)G.tx(x+w/2,y+h/2,String(v),Math.min(w,h)*.6,{b:1,c:v?f===GO?INK:WHITE:"#777777"})},
      reihe=(y,h,v,f)=>{const b=v==null?[]:B.bits(p,v);for(let i=0;i<n;i++)zelle(2+i,y,1,h,b[i],f)},kasten=(x,y,w,h,c)=>{G.re(x,y,w,h,{s:INK,w:.04,r:.14,f:c&&!sol?PALE:WHITE});if(c)befehl(G,x+w/2,y+h/2,c,Math.min(h,.95))},wort=(x,y,t,w,o={})=>G.tx(x,y,t,Math.min(.42,w/TW(t,1,"B")),{b:1,...o});
    let y=0;
    if(m==="quad"){const q=bitQ(n),S=q*n;for(let i=0;i<=L;i++){const x=i%3*(S+.6),Y=(i/3|0)*(S+1.2),v=mu(i),b=v==null?[]:B.bits(p,v);if(i)kasten(x,Y,1.45,.82,cmd(i));if(!i)wort(x,Y+.45,$t("Start"),S,{a:"s"});if(i===L)wort(x+1.6,Y+.45,$t("Ziel##Muster"),S-1.6,{a:"s"});
        for(let k=0;k<n*n;k++)zelle(x+k%n*q,Y+.92+(k/n|0)*q,q,q,b[k],i===L?ZI:i?MID:DU);G.re(x,Y+.92,S,S,{s:INK,w:i===L||!i?.07:.04})}y=Math.ceil((L+1)/3)*(S+1.2)}
    else{const two=m==="doppelt",h=.95,H=two?2:1.2,hd=p.mask??p.mid;
      if(hd!=null){reihe(0,h,hd,fb(BL,"#777777"));wort(0,h/2,p.mask!=null?$t("Maske"):$t("Unterwegs"),1.8,{a:"s",c:fb(BL,INK)});G.ln(0,1.2,n+2,1.2,.025,MID);y=1.45}
      if(m==="zahl"){for(let i=0;i<n;i++)G.tx(2.5+i,.22,String(2**(n-1-i)),n>10&&i<2?.32:.36,{c:"#555555"});y=.5}
      for(let i=0;i<=L;i++){if(i===L){wort(2,y+.2,$t("Ziel##Muster"),3,{a:"s"});y+=.45}const v=mu(i),f=i===L?ZI:i?MID:DU,hh=two?1.75:h;
        if(i)kasten(0,y+(hh-.95)/2,1.75,.95,cmd(i));else wort(0,y+hh/2,$t("Start"),1.8,{a:"s"});
        if(m==="zahl"&&i===L&&!sol){G.re(2,y,n,h,{f:fb(GOL,PALE)});G.tx(2+n/2,y+h/2,String(p.z),.62,{b:1})}
        else if(two){const a=v==null?[null,null]:B.parts(p,v);reihe(y,.87,a[0],f);reihe(y+.88,.87,a[1],f)}else reihe(y,h,v,f);
        G.re(2,y,n,hh,{s:INK,w:i===L||!i?.07:.045});if(!(m==="zahl"&&i===L&&!sol))G.ln(2+n/2,y,2+n/2,y+hh,.06,INK);y+=H}}
    y+=.3;const W=m==="quad"?3*bitQ(n)*n+1.2:n+2;
    // below the puzzle, not in the solutions at the back (sol 2): the cards to put in order, or the commands there are
    const zwei=m!=="quad"&&W<9?2:3,w=W/zwei,wo=i=>[i%zwei*w,y+(i/zwei|0)*.74],N={M:$t("spiegeln"),I:$t("umkehren"),H:$t("Hälfte"),P:$t("plus eins"),T:$t("drehen"),Z:$t("1. Zeile")},gr=(L,b)=>Math.min(.42,...L.filter(c=>N[c[0]]).map(c=>b/TW(N[c[0]],1)));
    if(sol===2)return;
    if(p.kit){const z=gr(p.kit,w-1.2);p.kit.forEach((c,i)=>{const[x,Y]=wo(i),t=N[c[0]];G.re(x,Y,w-.15,.62,{s:MID,w:.03,r:.1});befehl(G,t?x+.45:x+w/2-.08,Y+.31,c,.62);if(t)G.tx(x+.92,Y+.31,t,z,{a:"s"})})}
    else{const E=m==="quad"?["S","T","Z"]:m==="maske"?["S","I","A","O","X"]:["S","M","I","H","P"],z=Math.min(gr(E,w-.95),(w-.95)/TW($t("schieben"),1));
      E.forEach((c,i)=>{const[x,Y0]=wo(i),Y=Y0+.31,t=c==="S"?$t("schieben"):N[c];if(c==="S")for(const[a,b,d]of m==="quad"?[[.2,0,Math.PI],[.55,0,0],[.375,-.17,-Math.PI/2],[.375,.17,Math.PI/2]]:[[.2,0,Math.PI],[.52,0,0]])arrow(G,x+a,Y+b,d,m==="quad"?.12:.14,INK,.04);else if(t)befehl(G,x+.36,Y,c,.6);else G.tx(x+.06,Y,{A:$t("UND"),O:$t("ODER"),X:$t("XOR")}[c],.36,{b:1,a:"s"});if(t)G.tx(x+.78,Y,t,z,{a:"s"});if(p.no===c)G.ln(x+.02,Y+.22,x+Math.min(w-.1,.8+TW(t,z)),Y-.22,.07,fb(RO,INK))})}}},
suiso:{n:"Wasserstand",c:8,li:v=>v==="oel"?1.5:v==="waben"?.85:.94,
  sz:v=>v==="waben"?{k:3,m:4,g:5,x:6}:all4(6,8,10,12),
  foot:(v,s)=>v==="waben"?[2*s+.27,(2*s-2)*S3/2+2.775]:v==="oel"?[s+1.53,s+1.53]:[s+.97,s+.97],
  // t: tank of every cell; the examples leave out keys named g
  gen(v,s,lv,r){const q=eng("suiso").gen(v,s,lv,r);if(!q)return null;const{g,...o}=q;return{...o,t:g}},
  ziel:$t("Fülle die Becken, bis jede Zahl stimmt."),
  schritte:[[$t("Becken füllen"),$t("Dicke Linien teilen das Feld in Becken. Jedes Becken kann ganz voll, teilweise voll oder leer sein.")],[$t("Gleich hoch"),$t("Wasser sammelt sich unten. In einem Becken steht es überall gleich hoch, auch wenn sich das Becken verzweigt.")],[$t("Zahlen"),$t("Die Zahlen sagen, wie viele Felder in der Zeile oder Spalte unter Wasser stehen.")]],
  tipp:$t("Male nasse Felder aus und mach in trockene ein Kreuz."),
  draw(G,q,sol){let p=WASSER.get(q);if(!p)WASSER.set(q,p=eng("suiso").open({...q,g:q.t}));const n=q.n,hx=q.mode==="waben",two=q.mode==="oel",C=p.C,ox=hx?.85:two?1.5:.94,oy=hx?.8:ox,H=S3/2,val=p.sol,
      XY=C.map(c=>hx?[ox+c.x/2,oy+c.y*H]:[ox+c.x,oy+c.y]),nass=v=>v===1||v===2,hat=(t,y,f)=>p.T[t].c.some(i=>C[i].y===y&&f(val[i])),six=(x,y)=>[[x+.5,y],[x+1,y+.2887],[x+1,y+.866],[x+.5,y+1.1547],[x,y+.866],[x,y+.2887]];
    if(sol)C.forEach((c,i)=>{const[x,y]=XY[i],v=val[i];if(!v)return;const gas=p.T[c.t].gas,oel=v===3,f=oel?fb(GOL,"#eeeeee"):gas?fb(VIL,"#e2e2e2"):fb("#b9d6f0","#c6c6c6"),top=!gas&&!hat(c.t,c.y-1,oel?z=>z===3:nass),
          // Oil right above the surface of the water ends in the same wave, with a narrow gap
          low=oel&&c.n[2]!=null&&C[c.n[2]].t===c.t&&nass(val[c.n[2]])?welle(x,y+1.12,1,.07).reverse():null;
        if(top){const h=y+(hx?.42:v===1?.5:.2);G.po([...welle(x,h,1,.07),...(hx?[[x+1,y+.866],[x+.5,y+1.1547],[x,y+.866]]:low||[[x+1,y+1],[x,y+1]])],{f})}else hx?G.po(six(x,y),{f}):low?G.po([[x,y],[x+1,y],...low],{f}):G.re(x,y,1.01,1.01,{f});
        if(gas)for(const a of[.3,.5,.7])G.po(Array.from({length:11},(_,k)=>[x+a+.055*Math.sin(k*Math.PI/5),y+.2+k*.06]),{s:fb(VI,"#777777"),w:.035,open:1})
        else if(oel)for(const[a,b,r]of top?[[.28,.56,.06],[.7,.66,.08],[.4,.84,.05]]:[[.68,.2,.055],[.28,.38,.075],[.72,.6,.065],[.35,.82,.055]])G.ci(x+a,y+b,r,{s:fb("#b07a10","#555555"),w:.03})});
    if(hx)C.forEach((_,i)=>G.po(six(...XY[i]),{s:"#a5a5a5",w:.02}));else grid(G,ox,oy,n,n,{frame:0});
    if(sol)C.forEach((c,i)=>{const[x,y]=XY[i],v=val[i];if(!v||p.T[c.t].gas)return;const oel=v===3;if(!hat(c.t,c.y-1,oel?z=>z===3:nass))G.po(welle(x,y+(hx?.42:v===1?.5:.2),1,.07),{s:oel?fb("#b07a10","#555555"):fb(BL,INK),w:.06,open:1,cap:1});
      // Edge of the water where it touches a rock without a wall between
      if(p.rock.size)c.n.forEach((o,k)=>{if(o==null||!p.rock.has(o)||C[o].w!==c.w)return;const top=!hat(c.t,c.y-1,nass);if(k===3&&top)return;const[a,b,d,e]=[[1,0,1,1],[0,0,0,1],[0,1,1,1],[0,0,1,0]][k];G.po([[x+a,y+Math.max(b,top?.2:0)],[x+d,y+e]],{s:fb(BL,INK),w:.06,open:1,cap:1})})});
    for(const i of q.X.rock||[]){const[x,y]=XY[i];G.po([[.14,.74],[.12,.52],[.26,.32],[.52,.17],[.76,.24],[.88,.5],[.84,.78],[.5,.86]].map(([a,b])=>[x+a,y+b]),{f:fb(ROCK,"#737373")});G.po([[.34,.44],[.44,.34],[.56,.32]].map(([a,b])=>[x+a,y+b]),{s:WHITE,w:.04,open:1,cap:1})}
    p.T.forEach((t,k)=>{if(!t.gas)return;const i=t.c.filter(i=>C[i].y===t.y0).sort((a,b)=>C[a].x-C[b].x)[0],[x,y]=XY[i],c=fb(VI,"#444444");if(sol&&val[i])return;const X=x+.23,Y=y+(hx?.3:.13),A=(r,b,e)=>Array.from({length:17},(_,k)=>{const q=b+(e-b)*k/16;return[r*Math.sin(q),-r*Math.cos(q)]});G.po([...A(.06,-Math.PI/2,Math.PI/2).map(q=>[X+q[0],Y+.06+q[1]]),...A(.11,.577,2*Math.PI-.577).map(q=>[X+q[0],Y+.362+q[1]])],{s:c,w:.035});G.ln(X,Y+.17,X,Y+.36,.045,c);G.ci(X,Y+.362,.058,{f:c})});
    const E=hx?[[1,.2887,1,.866],[0,.2887,0,.866],[1,.866,.5,1.1547],[0,.866,.5,1.1547],[.5,0,1,.2887],[.5,0,0,.2887]]:[[1,0,1,1],[0,0,0,1],[0,1,1,1],[0,0,1,0]];
    C.forEach((c,i)=>c.n.forEach((o,k)=>{if(o!=null&&(C[o].w===c.w||o<i))return;const[x,y]=XY[i],e=E[k];G.ln(x+e[0],y+e[1],x+e[2],y+e[3],.075,INK)}));
    for(const[a,b]of q.X.pipe||[]){const[x,y]=XY[Math.max(a,b)];rohr(G,x,y+.66,1)}
    const half=s=>s%2?(s>1?s>>1:"")+"½":String(s/2);
    p.L.forEach(l=>{let x,y,dx=0,dy=0;if(!hx)[x,y,dx,dy]=l.k==="r"?[ox-.44,oy+C[l.c[0]].y+.5,1,0]:[ox+C[l.c[0]].x+.5,oy-.44,0,1];else{const c=l.c.reduce((a,b)=>l.k==="r"?C[b].x<C[a].x?b:a:l.k==="d"===C[b].y>C[a].y?b:a),[a,b]=XY[c];[x,y,dx,dy]=l.k==="r"?[a-.42,b+.577,1,0]:l.k==="d"?[a+.98,b+1.41,-.5,-.866]:[a+.98,b-.256,-.5,.866]}
      if(hx&&l.k!=="r")G.ln(x+dx*.3,y+dy*.3,x+dx*.46,y+dy*.46,.04,MID);
      if(l.hid)return G.tx(x,y,"?",.48,{b:1,c:"#777777"});
      if(two){G.ci(x,y,.28,{f:fb(BLL,WHITE),s:fb(BLL,MID),w:.025});G.tx(x,y,half(l.s&63),.42,{b:1});G.ci(x-.6*dx,y-.6*dy,.28,{f:fb(GOL,"#dcdcdc")});return G.tx(x-.6*dx,y-.6*dy,half(l.s>>6),.42,{b:1})}
      const t=half(l.lie?l.s0:l.s);G.tx(x,y,t,t.length>1&&t.endsWith("½")?t.length>2?.33:.38:t.length>2?.38:.48,{b:1})})}},
fusen:{n:"Auftrieb",c:8,li:v=>v==="wind"?.12:.92,
  sz:v=>all4(6,8,10,12),
  foot:(v,s)=>v==="wind"?[s+1.04,s+1.56]:v==="summe"?[s+1.04,s+.98]:[s+1.84,s+.98],
  // t: room of every cell; the examples leave out keys named g
  gen(v,s,lv,r){const q=eng("fusen").gen(v,s,lv,r);if(!q)return null;const{g,...o}=q;return{...o,t:g}},
  ziel:$t("Setze in jeden Raum einen Ballon und einen Stein."),
  schritte:[[$t("Räume"),$t("Dicke Linien teilen das Feld in Räume. In jeden Raum gehören genau ein Ballon und ein Stein.")],[$t("Steigen und fallen"),$t("Ein Ballon steigt nach oben, bis ihn der Rand, ein grauer Balken oder ein anderer Ballon aufhält. Ein Stein fällt genauso nach unten. Die Linien der Räume halten nichts auf.")],[$t("Zahlen"),$t("Links steht, wie viele Ballons in der Zeile sind, rechts, wie viele Steine.")]],
  tipp:$t("Zeichne für einen Ballon einen Kreis und für einen Stein ein Viereck."),
  draw(G,q,sol){const p=eng("fusen").open({...q,g:q.t}),n=q.n,wd=q.mode==="wind",one=q.mode==="summe",flip=q.X&&q.X.flip||[],ox=wd?.12:.92,oy=wd?1.5:.92,xy=i=>[ox+i%n+.5,oy+(i/n|0)+.5];
    for(const x of flip)G.re(ox+x,oy,1,n,{f:fb(BLL,"#e4e4e4")});
    grid(G,ox,oy,n,n,{frame:0,c:"#b4b4b4"});
    q.d.forEach((k,i)=>{const[x,y]=xy(i);if(k===1)balken(G,x,y);else if(k===2)netz(G,x,y)});
    if(sol)q.z.forEach((v,i)=>{const[x,y]=xy(i),f=flip.includes(i%n);if(v===1)ballon(G,x,y,{a:wd?1:f?2:0});else if(v===2)brocken(G,x,y,{a:f?2:0})});
    for(let i=0;i<n*n;i++){const[x,y]=xy(i);if(i%n<n-1&&q.t[i]!==q.t[i+1])G.ln(x+.5,y-.5,x+.5,y+.5,.075,INK);if(i+n<n*n&&q.t[i]!==q.t[i+n])G.ln(x-.5,y+.5,x+.5,y+.5,.075,INK)}
    G.re(ox,oy,n,n,{s:INK,w:.085});
    for(const x of flip)arrow(G,ox+x+.5,oy-.36,Math.PI/2,.22,fb(BL,"#444444"),.05);
    if(wd){ballon(G,ox+.3,.42,{a:1,k:.62});G.ln(ox+.8,.42,ox+n-.55,.42,.045,fb(VI,"#444444"));arrow(G,ox+n-.5,.42,0,.22,fb(VI,"#444444"),.045);brocken(G,ox+n+.46,oy-.34,{k:.6})}
    else if(one){ballon(G,ox-.68,oy-.38,{k:.5});brocken(G,ox-.24,oy-.36,{k:.46})}
    else{ballon(G,ox-.46,oy-.42,{k:.64});brocken(G,ox+n+.46,oy-.36,{k:.6})}
    p.L.forEach(l=>{const[x,y]=l.w===0&&wd?[ox+l.y+.5,oy-.42]:l.w===1?[ox+n+.46,oy+l.y+.5]:[ox-.46,oy+l.y+.5];l.hid?G.tx(x,y,"?",.48,{b:1,c:"#777777"}):G.tx(x,y,String(l.s),.5,{b:1,c:l.w===0?fb("#6b3f96",INK):INK})})}},
damu:{n:"Stausee",c:8,li:v=>v==="mauer"?1.2:.9,
  sz:v=>all4(6,8,10,12),
  foot:(v,s)=>[s+(v==="summe"?1:1.8)+(v==="mauer"?.6:0),s+1.66],
  gen(v,s,lv,r){const q=eng("damu").gen(v,s,lv,r);if(!q)return null;const{g,...o}=q;return o},
  ziel:$t("Staple Steine, bis alle Zahlen am Rand stimmen."),
  schritte:[[$t("Steine"),$t("Male die Felder aus, in denen Steine liegen. Ein Stein liegt immer auf dem Boden oder auf einem anderen Stein.")],[$t("Regen"),$t("Der Regen füllt jede Mulde bis zu ihrem niedrigeren Rand. Was höher steigen würde, läuft links oder rechts hinaus.")],[$t("Zahlen"),$t("Links steht, wie viele Steine in der Reihe liegen, rechts, wie viele Felder dort unter Wasser sind. Unten steht bei manchen Spalten, wie tief das Wasser dort ist.")]],
  tipp:$t("Zeichne eine kleine Welle in jedes Feld, in dem sicher Wasser steht."),
  // p.pur: only the valley, for the small pictures
  draw(G,p,sol){const q=eng("damu").open(p),{n,h}=p,m=p.mode==="mauer"?.3:0,ox=(p.pur?0:.9)+m,oy=p.pur?0:.7,B=oy+h,Y=k=>B-k,BLAU=fb("#b9d6f0","#dedede");
    if(sol){q.V.forEach((v,i)=>{for(let k=p.z[i];k<v;k++)G.re(ox+i-.005,Y(k+1)-.005,1.01,1.01,{f:BLAU})})}
    grid(G,ox,oy,n,h,{frame:.03,c:sol?"#a9a9a9":MID});
    if(sol)q.V.forEach((v,i)=>{if(v>p.z[i])G.po(welle(ox+i,Y(v),1,.06),{s:fb(BL,"#555555"),w:.055,open:1});if(p.mode==="trocken"&&p.z[i]<=v){let a=i,b=i;while(a>=0&&p.z[a]<=v)a--;while(b<n&&p.z[b]<=v)b++;if(a>=0&&b<n&&Math.min(p.z[a],p.z[b])===v+1)G.ln(ox+i+.08,Y(v+1),ox+i+.92,Y(v+1),.045,fb(BL,"#777777"),[.14,.12])}});
    p.b.forEach((b,i)=>{for(let k=0;k<b;k++){const x=ox+i,y=Y(k+1);G.re(x-.005,y-.005,1.01,1.01,{f:"#a6a6a6"});for(const[a,c,d]of[[.12,.45,.3],[.15,.88,.66],[.6,.9,.3]])G.ln(x+a,y+c,x+a+d,y+c-d*.9,.035,"#7d7d7d")}if(b)G.ln(ox+i,Y(b),ox+i+1,Y(b),.06,"#555555");if(i&&p.b[i-1]!==b)G.ln(ox+i,Y(b),ox+i,Y(p.b[i-1]),.06,"#555555")});
    if(sol)p.z.forEach((z,i)=>{for(let k=p.b[i];k<z;k++)mauerstein(G,ox+i+.5,Y(k)-.5,i+k)});
    if(m)p.w.forEach((w,j)=>{const x=j?ox+n:ox-m;G.re(x,Y(w),m,w,{f:"#8f8f8f",s:INK,w:.05});for(let k=1;k<w;k++)G.ln(x,Y(k),x+m,Y(k),.03,INK)});
    p.bo.forEach((k,i)=>k!=null&&kahn(G,ox+i+.5,Y(k+1)+.1));
    G.ln(ox-m-.02,B,ox+n+m+.02,B,.11,INK);
    for(const i of p.d){G.re(ox+i+.2,B-.07,.6,.26,{f:WHITE,s:INK,w:.05});for(const d of[.35,.5,.65])G.ln(ox+i+d,B-.03,ox+i+d,B+.15,.045,INK)}
    if(p.pur)return;
    const c1=fb("#7a5a30",INK),c2=fb("#2b62a0",INK),z=(x,y,v,c)=>G.tx(x,y,v==null?"?":String(v),.5,{b:1,c:v==null?"#777777":c}),xl=.44,xr=ox+n+m+.46;
    mauerstein(G,xl,.34,0,.5);if(p.su)tropf(G,xl+.52,.36,.9);else tropf(G,xr,.36,1.1);
    for(let k=0;k<h;k++){const y=Y(k)-.5;if(p.su)z(xl,y,p.su[k],INK);else{z(xl,y,p.st[k],c1);z(xr,y,p.wa[k],c2)}}
    p.co.forEach((v,i)=>v!=null&&z(ox+i+.5,B+.6,v,c2))}},
jishaku:{n:"Magnete",c:8,li:v=>.86,
  sz:v=>all4(6,8,10,12),
  foot:(v,s)=>v==="ladung"?[s+.96,s+.92]:[s+1.72+(v==="waben"?.5:0),(v==="waben"?(s-1)*.866+1:s)+1.64],
  // t: the other end of every tile; the examples leave out keys named g
  gen(v,s,lv,r){const q=eng("jishaku").gen(v,s,lv,r);if(!q)return null;const{g,k,...o}=q;return{...o,t:g}},
  ziel:$t("Lege Magnete auf die Plättchen, bis alle Zahlen am Rand stimmen."),
  schritte:[[$t("Magnete"),$t("Auf jedem Plättchen liegt ein Magnet, oder es bleibt leer. Zeichne an das eine Ende eines Magneten ein Plus und an das andere ein Minus. Leere Plättchen streichst du durch.")],[$t("Zahlen"),$t("Links und oben steht, wie viele Pluspole in der Zeile oder Spalte sind. Rechts und unten steht, wie viele Minuspole es sind.")],[$t("Gleiche Pole"),$t("Plus liegt nie direkt neben, über oder unter Plus, Minus nie neben, über oder unter Minus. Über Eck ist es erlaubt.")]],
  tipp:$t("Eine 0 hilft sofort: In dieser Zeile oder Spalte gibt es keinen solchen Pol."),
  draw(G,p,sol){const q=eng("jishaku").open({...p,g:p.t}),n=p.n,hx=p.mode==="waben",rl=p.mode==="randlos",one=p.mode==="ladung",ox=.86,oy=.82,W=n+(hx?.5:0),H=hx?(n-1)*.866+1:n,mi=c=>{const x=c%n,y=c/n|0;return hx?[ox+x+.5+(y%2?.5:0),oy+y*.866+.5]:[ox+x+.5,oy+y+.5]};
    if(hx)for(let x=0;x<n;x+=2)G.po([...Array.from({length:n},(_,y)=>[mi(y*n+x)[0]-.5,mi(y*n+x)[1]]),...Array.from({length:n},(_,i)=>{const y=n-1-i;return[mi(y*n+x)[0]+.5,mi(y*n+x)[1]]})],{f:fb("#e6edf5","#e6e6e6")});
    else G.re(ox,oy,n,n,{s:"#8b8b8b",w:.035,d:rl?[.16,.12]:0});
    const T=[];p.t.forEach((e,c)=>{if(e<c)return;const[a,b]=mi(c),[x,y]=mi(e);let dx=x-a,dy=y-b;if(rl){if(dx>2)dx=-1;if(dy>2)dy=-1}T.push([c,e,a,b,dx,dy])});
    const alle=()=>{for(const[c,e,a,b,dx,dy]of T){const v=sol||q.fix.has(c)?p.z[c]:null,f={fest:q.fix.has(c),hx};magnet(G,a,b,dx,dy,v,f);if(rl&&(dx<0||dy<0))magnet(G,a-dx*n,b-dy*n,dx,dy,v,f)}};
    rl?G.clip(ox,oy,n,n,alle):alle();
    p.t.forEach((e,c)=>{if(e===-1)mutterE(G,...mi(c))});
    const z=(x,y,t,hid,b)=>G.tx(x,y,hid?"?":t,one?.44:.5,{b:1,c:hid?"#777777":b===1?fb("#8a5f08",INK):b===2?fb("#2b62a0",INK):INK});
    q.L.forEach(l=>{const[x0,y0]=mi(l.c[0]),[x1,y1]=mi(l.c[n-1]),r=l.k==="r";if(one)z(r?ox-.46:x0,r?y0:oy-.42,(l.d>0?"+":l.d<0?"−":"")+Math.abs(l.d),0,0);else{z(r?ox-.44:x0,r?y0:oy-.42,String(l.p),l.hp,1);z(r?ox+W+.44:x1,r?y0:oy+H+.42,String(l.m),l.hm,2)}});
    if(!one){pol(G,ox-.44,oy-.42,1,.62);pol(G,ox+W+.44,oy+H+.42,2,.62)}}},
naname:{n:"Schräglage",c:8.4,li:v=>.3,
  sz:v=>v==="rauten"?all4([3,3],[4,5],[5,7],[6,9]):all4([5,5],[7,7],[8,10],[10,13]),
  foot:(v,s)=>v==="rauten"?[(s[0]+.5)*1.36,((s[1]-1)*S3/2+1.1547+.5)*1.36]:[s[0]+.6,s[1]+.6],
  gen:(v,s,lv,r)=>eng("naname").gen(v,(v==="rauten"?DIMR:DIMN)[s[0]],lv,r),
  ziel:$t("Zeichne in jede Kachel einen schrägen Strich."),
  schritte:[[$t("Striche"),$t("In jede Kachel kommt ein Strich von einer Ecke zur Ecke gegenüber. Einige Striche stehen schon da.")],[$t("Zahlen"),$t("Eine Zahl sagt, wie viele Striche an ihrer Ecke ankommen.")],[$t("Keine Ringe"),$t("Die Striche dürfen nirgends einen geschlossenen Ring bilden.")]],
  tipp:$t("Eine 0 oder eine 4 verrät sofort alle Striche ringsum."),
  draw(G,p,sol){const e=eng("naname"),q=e.open(p),R=p.mode==="rauten",mitte=t=>[(t.q[0][0]+t.q[2][0])/2,(t.q[0][1]+t.q[2][1])/2],m=R?.25:.3,CO=[()=>fb("#9a7416",INK),()=>fb(VI,"#555555")],TI=[()=>fb(GOL,WHITE),()=>fb(VIL,"#d4d4d4")];
    G.at(m*(R?1.36:1),m*(R?1.36:1),()=>{
      q.T.forEach((t,i)=>G.po(t.q,{f:p.col?TI[p.col[i]]():0,s:"#a9a9a9",w:.025}));
      if(p.mode==="rundum")for(const x of[0,p.w])G.ln(x,0,x,p.h,.05,"#555555",[.13,.1]);
      q.T.forEach((t,i)=>{const g=p.giv[i]!=null,v=g?p.giv[i]:sol?p.sol[i]:null,[x,y]=mitte(t);if(v===2)G.ci(x,y,.085,{f:fb(BL,"#555555")});else if(v!=null){const a=t.q[v],b=t.q[v+2];G.ln(a[0],a[1],b[0],b[1],R?.075:.095,g?INK:fb(BL,"#7a7a7a"))}
        if(p.grp){const j=p.grp.findIndex(z=>z.includes(i));if(j>=0){G.ci(x+.3,y,.15,{f:WHITE});G.tx(x+.3,y,LET[j],.27,{b:1,c:"#444444"})}}});
      const r=R?.165:.235,z=R?.25:.35,C=[];q.V.forEach((v,i)=>{C.push([i,v.x,v.y]);if(p.mode==="rundum"&&!v.x)C.push([i,p.w,v.y])});
      for(const[i,x,y]of C){if(q.sy&&q.sy.has(i)){const j=q.sy.get(i),f=[()=>fb("#c98a10",INK),()=>fb(BL,INK),()=>fb(GR,INK),()=>fb(VI,INK)][j]();G.ci(x,y,.27,{f:WHITE,s:f,w:.035});G.po(j===0?star(x,y,.2):j===1?[[x,y-.16],[x+.17,y+.12],[x-.17,y+.12]]:j===2?[[x-.125,y-.125],[x+.125,y-.125],[x+.125,y+.125],[x-.125,y+.125]]:[[x,y-.18],[x+.18,y],[x,y+.18],[x-.18,y]],j>1?{f:WHITE,s:f,w:.05}:{f});continue}
        const N=q.N.get(i);if(!N){if(!sol)G.ci(x,y,.04,{f:"#8b8b8b"});continue}
        if(N.k==="s"){const w=.36;G.po([[x,y-w],[x+w,y],[x,y+w],[x-w,y]],{f:fb(BLL,"#dedede"),s:INK,w:.04})}else G.ci(x,y,r,{f:N.c!=null?TI[N.c]():WHITE,s:N.c!=null?CO[N.c]():"#555555",w:N.c!=null?.045:.028});G.tx(x,y,String(N.n),z,{b:1})}},R?1.36:1)}},
boheki:{n:"Virenschutz",c:8,li:v=>v==="rand"?.86:0,
  sz:v=>v==="waben"?{k:3,m:4,g:5,x:6}:all4(6,8,10,12),
  foot:(v,s)=>v==="waben"?[2*s-1,(2*s-2)*S3/2+1.1547+.8]:v==="rand"?[s+.86,s+1.6]:[s,s+.8],
  // L: the firewalls of the solution; the examples leave out keys named S
  gen(v,s,lv,r){const q=eng("boheki").gen(v,s,lv,r);if(!q)return null;const{S,...o}=q;return{...o,L:S}},
  ziel:$t("Schütze alle Computer vor den Viren."),
  schritte:[[$t("Firewalls"),$t("Zeichne genau so viele Firewalls in leere Felder, wie über dem Feld steht.")],[$t("Viren"),$t("Viren breiten sich waagerecht und senkrecht über die leeren Felder aus. Firewalls und graue Schränke halten sie auf. Kein Virus darf einen Computer erreichen.")],[$t("Verbindung"),$t("Alle Computer müssen miteinander verbunden bleiben. Auch ihre Verbindung geht nicht durch Firewalls oder Schränke.")]],
  tipp:$t("Mach in ein Feld ein Kreuz, wenn dort keine Firewall hinkommt."),
  draw(G,p,sol){const e=eng("boheki"),q={...p,S:p.L},F=e.fr(p),n=p.n,hx=p.mode==="waben",lt=p.mode==="leitung",ra=p.mode==="rand",ox=ra?.86:0,oy=(p.pur?0:.8)+ra*.8,
      P=F.C.map(c=>hx?[c.x/2+.5,oy+c.y*S3/2+1/S3]:lt?[c.x+.5+c.j[0],oy+c.y+.5+c.j[1]]:[ox+c.x+.5,oy+c.y+.5]),I=sol?e.sick(e.open(q),p.L):null,W=hx?2*n-1:n+ox;
    if(!p.pur){const t=$n(p.k,"{n} Firewall","{n} Firewalls")+(p.W?", "+$n(p.mv,"{n} steht falsch","{n} stehen falsch"):""),z=Math.min(.42,(W-.6)/TW(t,1,"B"));mauer(G,.32,.34,{k:.72});G.tx(.72,.34,t,z,{a:"s",b:1})}
    if(I)P.forEach(([x,y],i)=>{const k=I[i],f=k===2?fb(VIL,"#c4c4c4"):fb("#f6cfc8","#e2e2e2");if(!k)return;if(lt)G.ci(x,y,.37,{f});else if(hx)G.po(hexPts(x,y,1/S3),{f});else G.re(x-.5,y-.5,1.01,1.01,{f})});
    if(hx)P.forEach(([x,y])=>G.po(hexPts(x,y,1/S3),{s:"#8b8b8b",w:.03}));
    else if(lt)p.E.forEach(([a,b])=>p.K[a]===1||p.K[b]===1||G.ln(...P[a],...P[b],.05,"#777777"));
    else grid(G,ox,oy,n,n);
    P.forEach(([x,y],i)=>{const k=p.K[i],w=p.L.includes(i),a=p.W&&p.W.includes(i);
      if(k===1){if(!lt)schrank(G,x,y);return}
      if(lt)G.ci(x,y,k||(sol?w:a)?.41:.13,{f:k||(sol?w:a)?WHITE:"#ffffff",s:k||(sol?w:a)?0:"#555555",w:.045});
      if(I&&lt&&k>2)G.ci(x,y,.41,{f:k===4?fb(VIL,"#c4c4c4"):fb("#f6cfc8","#e2e2e2")});
      if(k===2)return rechner(G,x,y);if(k>2)return virus(G,x,y,k===4);
      if(p.T&&p.T[i])for(const d of[-.5,-.25,0,.25,.5])G.ln(x+Math.max(-.4,d-.4),y+Math.min(.4,d+.4),x+Math.min(.4,d+.4),y+Math.max(-.4,d-.4),.03,"#8b8b8b");
      if(sol&&w)mauer(G,x,y);else if(a)mauer(G,x,y,{weg:sol?1:0,...(sol?{f:WHITE,c:"#8b8b8b"}:{})})});
    if(ra){const z=(c,d)=>p.L.filter(i=>F.C[i][d]===c).length;for(let i=0;i<n;i++){G.tx(ox-.42,oy+i+.5,String(z(i,"y")),.5,{b:1});G.tx(ox+i+.5,oy-.36,String(z(i,"x")),.5,{b:1})}}}},
keiro:{n:"Rechenweg",c:7.8,
  sz:v=>v==="waben"?all4([4,4],[4,5],[5,6],[6,8]):all4([4,4],[5,5],[6,7],[8,10]),
  foot:(v,s)=>v==="waben"?[s[0]+.5,(s[1]-1)*S3/2+2/S3]:[s[0],s[1]+(v==="uebrig"?.75:0)],
  gen:(v,s,lv,r)=>eng("keiro").gen(v,s,lv,r),
  ziel:$t("Fülle das Feld mit Rechenwegen."),
  schritte:[[$t("Wege"),$t("Zeichne Wege von Feld zu Feld, nie schräg. Jeder Weg hat 5 bis 9 Felder und ergibt eine richtige Rechnung.")],[$t("Rechnen"),$t("Links vom Gleichheitszeichen steht die Rechnung, rechts das Ergebnis. Punkt vor Strich gilt auch hier.")],[$t("Alles füllen"),$t("Jedes Feld gehört zu genau einem Weg. Manche richtige Rechnung ist ein Köder und gehört nicht zur Lösung.")]],
  draw(G,p,sol){const g=eng("keiro").view(p),C=g.C,[W,H]=p.size,oy=p.left?.75:0,hid=new Set(p.hid||[]),SG={"-":"−","*":"×","/":"÷"},own=[];
    if(p.left){const t=$n(p.left,"{n} Ziffer übrig","{n} Ziffern übrig"),z=Math.min(.42,g.W/TW(t,1,"B"));G.tx(0,.3,t,z,{a:"s",b:1})}
    G.at(0,oy,()=>{if(p.holes)for(const h of p.holes)G.re(h%W,h/W|0,1,1,{f:"#5a5a5a"});
      if(hid.size)for(const c of hid)G.po(g.hex?hexPts(C[c].x,C[c].y,1/S3):C[c].v,{f:fb(BLL,PALE)});
      if(g.hex)C.forEach(c=>G.po(hexPts(c.x,c.y,1/S3),{s:"#8b8b8b",w:.025}));else{grid(G,0,0,W,H,{frame:p.mode==="randlos"?0:.05});if(p.mode==="randlos")for(const l of[[0,0,W,0],[W,0,W,H],[0,H,W,H],[0,0,0,H]])G.ln(...l,.05,INK,[.16,.12])}
      if(sol){p.sol.forEach((L,i)=>L.forEach(c=>own[c]=i));const nb=p.sol.map(()=>new Set());C.forEach((_,c)=>g.nb[c].forEach(d=>{if(own[c]!=null&&own[d]!=null&&own[c]!==own[d]){nb[own[c]].add(own[d]);nb[own[d]].add(own[c])}}));const F=[];p.sol.forEach((_,i)=>{let k=0;while([...nb[i]].some(j=>F[j]===k))k++;F[i]=k});
        const grau=[WHITE,"#e2e2e2","#c9c9c9","#efefef"],w=g.hex?.62:.74;p.sol.forEach((L,i)=>{const f=BUNT?TINT[F[i]%5]:grau[F[i]%4],T=[[]];L.forEach((c,k)=>{const q=[C[c].x,C[c].y];if(k&&g.wr(L[k-1],c)){const a=C[L[k-1]],u=Math.abs(q[0]-a.x)>1?-Math.sign(q[0]-a.x)*.5:0,v=Math.abs(q[1]-a.y)>1?-Math.sign(q[1]-a.y)*.5:0;T[T.length-1].push([a.x+u,a.y+v]);T.push([[q[0]-u,q[1]-v]])}T[T.length-1].push(q)});
          const E=[L[0],L[L.length-1]].map(c=>C[c]);for(const[d,c]of[[0,INK],[.07,f]]){for(const e of E)G.ci(e.x,e.y,(w-d)/2,{f:c});for(const P of T)if(P.length>1)G.po(P,{s:c,w:w-d,open:1})}
          if(!g.wr(L[0],L[1])){const a=C[L[0]],b=C[L[1]],u=b.x-a.x,v=b.y-a.y,x=a.x+u*.54,y=a.y+v*.54;G.po([[x-u*.07-v*.09,y-v*.07+u*.09],[x,y],[x-u*.07+v*.09,y-v*.07-u*.09]],{s:INK,w:.035,open:1})}})}
      for(const[a,b]of p.wall||[]){const A=C[a],B=C[b],x=(A.x+B.x)/2,y=(A.y+B.y)/2,l=g.hex?.29:.5,u=-(B.y-A.y)*l,v=(B.x-A.x)*l;G.ln(x-u,y-v,x+u,y+v,.14,fb(RO,INK))}
      C.forEach((c,i)=>{const t=p.ch[i],q=hid.has(i)&&!sol,s=t>="0"&&t<="9";q?G.tx(c.x-(g.hex?.2:.3),c.y-.27,"?",.3,{b:1,c:"#555555"}):G.tx(c.x,c.y,SG[t]||t,g.hex?.48:.54,{b:hid.has(i)?1:0,m:hid.has(i)?0:1,c:s||!BUNT?INK:"#8a6a14"});if(sol&&s&&p.left&&own[i]==null)G.ci(c.x,c.y,.34,{s:"#777777",w:.035,d:[.1,.08]})})})}},
to:{n:"Zehnerpaare",c:8,
  sz:v=>v==="schraeg"?{k:[4,5],m:[6,7],g:[8,10]}:all4([4,5],[6,7],[8,10],[9,12]),foot:(v,s)=>v==="hex"?[s[0]+.5,(s[1]-1)*S3/2+2/S3]:[s[0],s[1]+(v==="summe"||v==="mal"?.9:0)],
  gen:(v,s,lv,r)=>eng("to").gen(v,s,lv,r),
  ziel:$t("Räume das Feld leer."),
  schritte:[[$t("Paare"),$t("Streiche immer zwei Zahlen durch, die zusammen 10 ergeben, bis das Feld leer ist.")],[$t("Freie Sicht"),$t("Die zwei stehen in derselben Zeile oder Spalte. Dazwischen liegen nur leere oder durchgestrichene Felder.")]],
  tipp:$t("In der Lösung sagt die kleine Zahl, als wievieltes Paar du sie streichst."),
  draw(G,p,sol){const hex=p.mode==="hex",oy=p.mode==="summe"||p.mode==="mal"?.9:0,P=p.v.map((_,i)=>{const x=i%p.C,y=i/p.C|0;return hex?[x+.5+(y&1?.5:0),y*S3/2+1/S3]:[x+.5,y+.5]});
    if(oy)G.tx(0,.38,p.op==="x"?$t("Produkt {a}",{a:p.t}):$t("Summe {a}",{a:p.t}),.5,{b:1,a:"s"});
    G.at(0,oy,()=>{if(sol)p.sol.forEach(([a,b])=>{const[x,y]=P[a],[u,v]=P[b];if(p.mode==="rund"){const e=eng("to").geo("classic",p.C,p.R).paths;const ok=x===u||y===v;if(!ok)return}G.ln(x,y,u,v,.1,fb("#f6d88a","#dedede"))});
      if(hex)P.forEach(([x,y])=>G.po(hexPts(x,y,1/S3),{s:"#8b8b8b",w:.03}));else grid(G,0,0,p.C,p.R);
      const nr=[];if(sol)p.sol.forEach(([a,b],k)=>nr[a]=nr[b]=k+1);
      P.forEach(([x,y],i)=>{if(p.wall&&p.wall[i]){G.re(x-.5,y-.5,1,1,{f:"#4a4a4a"});return}if(p.v[i]==null){hex?0:G.ci(x,y,.05,{f:SOFT});return}if(p.last===i)G.ci(x,y,.4,{f:fb(GOL,WHITE),s:INK,w:.045});if(sol&&p.lone===i)G.re(x-.4,y-.4,.8,.8,{f:fb(GOL,WHITE),s:INK,w:.05,r:.1});
        if(sol&&nr[i]){G.tx(x-.14,y+.1,String(p.v[i]),.5,{m:1});G.tx(x+(hex?.42:.46),y-.24,String(nr[i]),.36,{a:"e",c:"#444444"})}else G.tx(x,y,String(p.v[i]),.56,{m:1})})})}},
kazu:{n:"Zielzahl",c:8,
  sz:v=>v==="zeichen"||v==="kette"?{k:"klein",m:"mittel",g:"gross"}:all4("klein","mittel","gross","mega"),
  foot(v,s){const T=v==="kette"?{klein:2,mittel:3,gross:4}[s]:v==="zeichen"?{klein:1,mittel:1,gross:2}[s]:{klein:1,mittel:1,gross:2,mega:3}[s];return v==="zeichen"?[s==="klein"?6.4:8.4,T*1.5+.2]:[s==="klein"?6.4:7.4,(s==="gross"||s==="mega"||false?2.5:1.3)+T*(s==="klein"?3.7:s==="mittel"?5.25:4.4)]},
  gen:(v,s,lv,r)=>eng("kazu").generate(s,LVN[lv],v,r),
  ziel:$t("Rechne dich genau zum Ziel."),
  schritte:[[$t("Zahlen"),$t("Jede Zahl im Kasten darfst du nur einmal benutzen, auch bei mehreren Zielen. Es dürfen Zahlen übrig bleiben.")],[$t("Rechnen"),$t("Erlaubt sind Plus, Minus, Mal und Geteilt. Jedes Ergebnis ist eine ganze Zahl über 0, mit der du weiterrechnen darfst.")],[$t("Aufschreiben"),$t("In jede Zeile kommt ein Rechenschritt.")]],
  draw(G,p,sol,v,s){const[W]=SPIELE.kazu.foot(p.mode,s),sg={"+":"+","-":"−","*":"·","/":":"};
    if(p.rows){let q=0,g=0;p.T.forEach((t,r)=>{const n=p.rows[r],N=p.N.slice(q,q+n);q+=n;const w=W/(n*2),y=r*1.5+.7;N.forEach((a,i)=>{G.tx((i*2+.45)*w,y,String(a),.5,{b:1});if(i<n-1){const x=(i*2+1.42)*w;G.re(x-.26,y-.28,.52,.56,{s:MID,w:.03,r:.08});if(sol)G.tx(x,y,sg[p.sg[g]],.46,{});g++}});G.tx((n*2-1+.35)*w,y,"= "+t,.5,{b:1})});return}
    const C=p.N.length>6?Math.ceil(p.N.length/2):p.N.length,cw=Math.min(1.18,W/C),rows=Math.ceil(p.N.length/C);
    p.N.forEach((a,i)=>{const x=(i%C)*cw,y=(i/C|0)*1.1;G.re(x+.04,y+.05,cw-.1,.95,{s:INK,w:.035,r:.14});G.tx(x+cw/2,y+.53,String(a),String(a).length>2?.4:.5,{b:1})});
    const room=SPIELE.kazu.foot(p.mode,s)[1]-rows*1.1-.2,T=p.T.length,h=room/T;let q=0;
    p.T.forEach((t,r)=>{const y=rows*1.1+.2+r*h;G.re(0,y+.05,W,.8,{f:fb(GOL,"#ececec"),r:.12});G.tx(.2,y+.46,$t("Ziel##Zahl"),.36,{a:"s"});G.tx(W-.2,y+.46,String(t),.54,{b:1,a:"e"});
      if(!r&&(p.no||p.max)){const w=p.no?({"+":$t("ohne Plus"),"-":$t("ohne Minus"),"*":$t("ohne Mal")})[p.no]:$t("höchstens {n} Schritte",{n:p.max}),l=.2+TW($t("Ziel##Zahl"),.36),e=W-.2-TW(String(t),.54,"B"),z=TXT.lang==="de"?.3:Math.min(.3,.3*(e-l-.3)/TW(w,.3));G.tx(TXT.lang==="de"?W/2-.2:(l+e)/2,y+.46,w,z,{})}
      const L=Math.max(1,Math.floor((h-1)/.82));let st=[];if(sol)while(q<p.sol.length){st.push(p.sol[q]);if(p.sol[q++][3]===t)break}
      for(let k=0;k<L;k++){const yy=y+.95+(k+1)*.82-.12;G.ln(0,yy,W,yy,.022,SOFT)}
      const zs=Math.min(.82,(h-1)/Math.max(1,st.length));st.forEach((a,k)=>G.tx(.2,y+.95+(k+1)*zs-zs/2,a[0]+" "+sg[a[1]]+" "+a[2]+" = "+a[3],Math.min(.42,zs*.56),{a:"s"}))})}}
};
const LET="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
// colours of the Nonogramm pictures on paper, and those that need white numbers
const HC={sand:"#e2c044",rot:"#c0392b",gruen:"#4f9a55",blau:"#3f74b5",lila:"#8d62ad",rosa:"#ee9fb6",orange:"#e58a37",braun:"#80573a",hell:"#d9cfb4",grau:"#8b8b8b"},HD=new Set(["rot","gruen","blau","lila","braun","grau"]);
// the same in black and white: the order of the colours decides
const HG=["#3a3a3a","#c9c9c9","#747474","#ebebeb"];
function clueRoom(p){const h=p.h;let a=0,b=0;p.cl.forEach((c,k)=>{if(k<h)a=Math.max(a,.38+c.reduce((s,q)=>s+(q[0]>9?.92:.62),0));else b=Math.max(b,.14+c.length*.84)});return[a,b]}
// Fleets by size: board and ships
const FLEETS=[[8,[4,3,2,2,1,1]],[10,[4,3,3,2,2,2,1,1,1]],[12,[5,4,4,3,3,2,2,2,1,1,1]]];
const FLEET_H=(v,s)=>v==="tetris"?s?2.6:2.2:1.7;
function piece(G,x,y,t,c){const m=.08,cx=x+.5,cy=y+.5,r=.42;if(t===2)return G.ci(cx,cy,r-.02,{f:c});if(t===3||t===1||t===8)return G.re(x+m,y+m,1-2*m,1-2*m,{f:c});
  // rounded end: 4 up, 5 right, 6 down, 7 left
  const a0={4:Math.PI,5:-Math.PI/2,6:0,7:Math.PI/2}[t],P=[];for(let k=0;k<=12;k++){const a=a0+k*Math.PI/12;P.push([cx+r*Math.cos(a),cy+r*Math.sin(a)])}const[u,w]={4:[0,r],5:[-r,0],6:[0,-r],7:[r,0]}[t],n=P.length-1;P.push([P[n][0]+u,P[n][1]+w],[P[0][0]+u,P[0][1]+w]);G.po(P,{f:c})}
function fleet(G,p,y){const z=p.z;if(p.mode==="secret"){G.tx(z/2,y+.05,$n(p.mx,"Längstes Schiff: {n} Feld","Längstes Schiff: {n} Felder"),.4,{});return}
  const k=.44,two=p.mode==="colors",n0=Math.ceil(p.fl.length/2);let L=p.shp?p.shp:p.fl.map(l=>Array.from({length:l},(_,i)=>[0,i]));
  const T=L.map((s,i)=>({s:s.map(([a,b])=>p.shp&&Math.max(...s.map(q=>q[0]))>Math.max(...s.map(q=>q[1]))?[b,a]:[a,b]),c:two?i>=flSplit(p.fl)?fb(VI,"#9a9a9a"):fb(GO,INK):fb(SHIP,INK)}));if(!two)T.sort((a,b)=>b.s.length-a.s.length);
  let x=0,row=0,hh=0;const rows=[[]];for(const t of T){const w=(Math.max(...t.s.map(q=>q[1]))+1)*k,h=(Math.max(...t.s.map(q=>q[0]))+1)*k;if(x+w>z+.01){x=0;rows.push([])}rows[rows.length-1].push({...t,x,w,h});x+=w+.32}
  let yy=y;for(const r of rows){const w=r[r.length-1].x+r[r.length-1].w,h=Math.max(...r.map(t=>t.h));for(const t of r)for(const[a,b]of t.s)G.re(t.x+(z-w)/2+b*k+.015,yy+a*k+.015,k-.03,k-.03,{f:t.c,r:.07});yy+=h+.24}}
const flSplit=f=>{for(let i=1;i<f.length;i++)if(f[i]>f[i-1])return i;return f.length};
// Bridges as lines, and the cells of every island
function paperBridges(B,p){if(!p.sv)p.sv=B.svOf(B.buildV(p),p.solution);const m=B.buildV(p),L=[];for(let e=0;e<m.E;e++)if(p.sv[e]){const[dx,dy]=m.dir[e];L.push({v:p.sv[e],dx,dy,seg:m.seg[e]})}
  return{w:p.w,h:p.h,mode:p.mode||"classic",islands:p.islands,cells:m.cells,lines:L,rocks:p.rocks,buoys:p.buoys,toll:p.toll,ships:p.ships,col:p.col,hid:p.hid}}
