// Small pictures for the rules pages: one for every variant that can be printed, each in a square of 3 x 3.
// They show the one thing that is new, not a whole puzzle. motiv3(G,g,v,x,y,w) draws the picture of variant v of game g, w wide.
const MOT=(()=>{
const GREY="#c9c9c9",LITE="#e0e0e0",DARK="#4a4a4a";
const cells=(G,w,h,L,f)=>L.forEach(([x,y])=>G.re(x,y,1.01,1.01,{f:f||LITE}));
const gr=(G,w=3,h=3,o={})=>grid(G,0,0,w,h,{w:.03,frame:.06,...o});
// f drawn on a field of w x h cells, as large as fits and in the middle
const feld=(G,w,h,f)=>{const s=3/Math.max(w,h);G.at((3-w*s)/2,(3-h*s)/2,f,s)};
const dg=(G,x,y,n,o={})=>G.tx(x+.5,y+.5,String(n),o.z||.62,{m:1,...o});
const weg=(G,x,y,n)=>{dg(G,x,y,n,{c:"#777777"});G.ln(x+.2,y+.8,x+.8,y+.2,.06,INK)}; // struck out: not allowed
const kreuz=(G,x,y,r=.24)=>{G.ln(x-r,y-r,x+r,y+r,.1,INK);G.ln(x-r,y+r,x+r,y-r,.1,INK)};
const spitze=(G,X,Y,k,q)=>{q*=.1;G.re(X-(k?.2:.13),Y-(k?.13:.2),k?.4:.26,k?.26:.4,{f:WHITE});G.po(k?[[X-.15,Y-q],[X,Y+q],[X+.15,Y-q]]:[[X-q,Y-.15],[X+q,Y],[X-q,Y+.15]],{s:INK,w:.065,open:1})};
const vier=(G,D,w,f)=>D.forEach((d,i)=>{const x=i%w,y=i/w|0;if(x<w-1)f(d,D[i+1],x+1,y+.5,0);if(i+w<D.length)f(d,D[i+w],x+.5,y+1,1)});
const linie=(G,P,o={})=>G.po(P,{s:o.c||INK,w:o.w||.15,open:o.zu?0:1,cap:1});
const pfeil=(G,x,y,a,b,c,l=.3)=>arrow(G,x,y,Math.atan2(b,a),l,c||INK,.08);
// ---- Sudoku
const sudoku={
 diag(G){feld(G,6,6,()=>{for(let i=0;i<6;i++)cells(G,6,6,[[i,i],[5-i,i]],GREY);grid(G,0,0,6,6,{w:.04,c:"#a5a5a5",frame:.12});G.ln(3,0,3,6,.09,INK);for(const k of[2,4])G.ln(0,k,6,k,.09,INK)})},
 windoku(G){feld(G,9,9,()=>{for(const[a,b]of[[1,1],[1,5],[5,1],[5,5]])G.re(b,a,3,3,{f:GREY});grid(G,0,0,9,9,{w:.05,c:"#a5a5a5",frame:.17});for(const k of[3,6]){G.ln(k,0,k,9,.13,INK);G.ln(0,k,9,k,.13,INK)}})},
 king(G){cells(G,3,3,[[0,0],[1,0],[2,0],[0,1],[2,1],[0,2],[1,2],[2,2]]);gr(G);dg(G,1,1,5,{b:1});for(const[x,y]of[[0,0],[2,0],[0,2],[2,2]])weg(G,x,y,5)},
 knight(G){cells(G,3,3,[[1,0],[2,1]],GREY);gr(G);linie(G,[[.5,2.12],[.5,.5],[.85,.5]],{c:"#9a9a9a",w:.08});linie(G,[[.85,2.5],[2.5,2.5],[2.5,2.05]],{c:"#9a9a9a",w:.08});dg(G,0,2,5,{b:1});weg(G,1,0,5);weg(G,2,1,5)},
 abst(G){cells(G,3,3,[[1,0],[0,1],[2,1],[1,2]]);gr(G);dg(G,1,1,4,{b:1});weg(G,1,0,3);weg(G,0,1,5);weg(G,2,1,3);weg(G,1,2,5)},
 par(G){const D=[4,1,3,5,6,2,9,8,7];D.forEach((d,i)=>{const x=i%3,y=i/3|0;if([0,3,4,7,8].includes(i))d%2?G.ci(x+.5,y+.5,.4,{f:fb(GOL,GREY)}):G.re(x+.1,y+.1,.8,.8,{f:fb(BLL,GREY)})});gr(G);D.forEach((d,i)=>dg(G,i%3,i/3|0,d))},
 gt(G){const D=[2,5,3,4,8,1,6,9,7];gr(G);D.forEach((d,i)=>dg(G,i%3,i/3|0,d));vier(G,D,3,(a,b,x,y,k)=>spitze(G,x,y,k,a>b?1:-1))},
 dots(G){const D=[3,4,8,6,5,1,9,7,2];gr(G);D.forEach((d,i)=>dg(G,i%3,i/3|0,d));vier(G,D,3,(a,b,x,y)=>{const d=Math.abs(a-b)===1,h=a===2*b||b===2*a;if(d||h)G.ci(x,y,.15,{f:d?INK:WHITE,s:INK,w:.06})})},
 jigsaw(G){const p=BEISPIEL.sudoku.jigsaw[1],N=p.N,c=["#d0d0d0","#ffffff","#efefef","#ffffff","#bdbdbd","#e2e2e2"],T=BUNT?faerbe([...p.reg],N):a=>c[a%6];feld(G,N,N,()=>{for(let i=0;i<N*N;i++)G.re(i%N,i/N|0,1.01,1.01,{f:T(p.reg[i])});grid(G,0,0,N,N,{w:.04,c:"#a5a5a5",frame:.13});for(let i=0;i<N*N;i++){const x=i%N,y=i/N|0;if(x<N-1&&p.reg[i]!==p.reg[i+1])G.ln(x+1,y,x+1,y+1,.12,INK);if(y<N-1&&p.reg[i]!==p.reg[i+N])G.ln(x,y+1,x+1,y+1,.12,INK)}})},
 killer(G){cells(G,3,3,[[0,0],[1,0],[1,1]],"#e6e6e6");gr(G);const D=(...a)=>G.ln(...a,.05,INK,[.14,.1]);D(.1,.1,1.9,.1);D(1.9,.1,1.9,1.9);D(1.9,1.9,1.1,1.9);D(1.1,1.9,1.1,.9);D(1.1,.9,.1,.9);D(.1,.9,.1,.1);G.re(.06,.05,.42,.36,{f:"#e6e6e6"});G.tx(.12,.27,"12",.32,{a:"s",b:1});dg(G,.12,.13,3);dg(G,1,0,4);dg(G,1,1,5)}};
// ---- Summen: two rows and two columns, R and C are the sums
const ks=(G,D,R,C,f)=>{for(const[x,y]of[[0,0],[1,0],[2,0],[0,1],[0,2]]){G.re(x,y,1,1,{f:"#d6d6d6"});if(x+y)G.ln(x,y,x+1,y+1,.03,MID)}f&&f();gr(G);const t=(s,x,y,a)=>G.tx(x,y,String(s),String(s).length>2?.34:.42,{b:1,a});R.forEach((s,j)=>s!=null&&t(s,.95,j+1.28,"e"));C.forEach((s,i)=>s!=null&&t(s,i+1.06,.74,"s"));D.forEach((d,i)=>d&&dg(G,1+i%2,1+(i/2|0),d))};
const kakuro={
 diag(G){ks(G,[3,1,2,0],[4,null],[5,null]);weg(G,2,2,3)},
 abst(G){ks(G,[4,0,0,1],[],[]);weg(G,2,1,5);weg(G,1,2,3)},
 par(G){ks(G,[4,3,1,6],[7,7],[5,9],()=>[4,3,1,6].forEach((d,i)=>{const x=1+i%2,y=1+(i/2|0);d%2?G.ci(x+.5,y+.5,.4,{f:fb(GOL,"#dcdcdc")}):G.re(x+.1,y+.1,.8,.8,{f:fb(BLL,"#dcdcdc")})}))},
 gt(G){const D=[5,2,3,4];ks(G,D,[7,7],[8,6]);vier(G,D,2,(a,b,x,y,k)=>spitze(G,x+1,y+1,k,a>b?1:-1))},
 hid(G){ks(G,[2,5,1,4],["?",5],[3,"?"])},
 pm(G){ks(G,[2,5,3,4],["+7","+7"],["×6","×20"])},
 mal(G){ks(G,[2,5,3,4],["×10","×12"],["×6","×20"])}};
// ---- Hochhäuser: a street from the side. h: floors, dark: hidden or in the shade
const haus=(G,x,h,o={})=>{const u=.42,w=.72,y=2.6-h*u;G.re(x-w/2,y,w,h*u,{f:o.f||WHITE,s:INK,w:.05});for(let i=0;i<h;i++)for(const d of[-.16,.16])G.re(x+d-.08,y+i*u+.12,.16,.18,{f:o.f?WHITE:INK})},boden=G=>G.ln(0,2.6,3,2.6,.07,INK),baum=(G,x)=>{G.re(x-.05,2.2,.1,.4,{f:fb("#80573a",DARK)});G.ci(x,1.98,.32,{f:fb(GR,"#8b8b8b")})};
const skyline={
 stock(G){haus(G,.42,2);haus(G,1.5,1,{f:GREY});haus(G,2.58,5);boden(G);G.tx(1.02,.42,"2 + 5 = 7",.44,{b:1})},
 sonne(G){G.ci(.42,.45,.24,{f:fb(GO,INK)});for(let k=0;k<8;k++){const a=k*Math.PI/4;G.ln(.42+.31*Math.cos(a),.45+.31*Math.sin(a),.42+.42*Math.cos(a),.45+.42*Math.sin(a),.05,fb(GO,INK))}haus(G,.42,2);haus(G,1.5,4);haus(G,2.58,2,{f:GREY});boden(G);moon(G,2.55,1.35,.22,"#777777")},
 luege(G){feld(G,4.4,3,()=>{G.at(.7,1,()=>{grid(G,0,0,3,1,{w:.03,frame:.06});[1,3,2].forEach((n,i)=>dg(G,i,0,n));G.tx(-.38,.5,"2",.62,{b:1});G.tx(3.38,.5,"3",.62,{b:1,c:"#777777"});G.ln(3.12,.84,3.66,.16,.07,INK)})})},
 park(G){haus(G,.42,2);baum(G,1.5);haus(G,2.58,3);boden(G)},
 platz(G){cells(G,3,3,[[1,1]],LITE);gr(G);const t=(n,x,y)=>G.tx(x,y,n,.34,{b:1});t("1",1.2,1.5);t("1",1.8,1.5);t("1",1.5,1.22);t("1",1.5,1.79);for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])pfeil(G,1.5+a*.98,1.5+b*.98,a,b,"#777777",.26)},
 diag(G){feld(G,4,4,()=>{for(let i=0;i<4;i++)cells(G,4,4,[[i,i],[3-i,i]]);gr(G,4,4,{w:.04,frame:.08});[1,3,4,2].forEach((n,i)=>dg(G,i,i,n,{z:.7}))})},
 frei(G){haus(G,.42,3);haus(G,1.5,1,{f:GREY});haus(G,2.58,3,{f:GREY});boden(G)}};
// ---- Zahlenweg: P cells in the order of the way
const mw=(G,P,o={})=>{const Q=P.map(([x,y])=>[x+.5,y+.5]);G.po(Q,{s:"#c4c4c4",w:.2,open:o.zu?0:1,cap:1})},zahlen=(G,P,o={})=>P.forEach(([x,y],i)=>dg(G,x,y,i+(o.ab||1),{z:.56}));
const wabe=(G,x,y,r,o={})=>G.po(hexPts(x,y,r),{f:o.f||WHITE,s:o.s||"#6f6f6f",w:o.w||.04});
const blume=(r=.58)=>{const d=r*S3;return[[1.5,1.5],...[0,1,2,3,4,5].map(k=>[1.5+d*Math.cos(k*Math.PI/3),1.5+d*Math.sin(k*Math.PI/3)])]};
const michi={
 schraeg(G){const P=[[0,0],[1,1],[2,0],[2,1],[1,2],[0,1]];mw(G,P);gr(G);zahlen(G,P)},
 waben(G){const B=blume(),P=[4,5,0,1,2];B.forEach(([x,y])=>wabe(G,x,y,.58));linie(G,P.map(i=>B[i]),{c:"#c4c4c4",w:.2});P.forEach((i,k)=>G.tx(B[i][0],B[i][1],String(k+1),.5,{m:1}))},
 randlos(G){G.at(.45,.45,()=>{const P=[[0,0],[1,0],[2,0]];gr(G);linie(G,[[1.5,1.5],[3.3,1.5]],{c:"#c4c4c4",w:.2});linie(G,[[-.3,1.5],[.5,1.5]],{c:"#c4c4c4",w:.2});gr(G);dg(G,1,1,4);dg(G,2,1,5);dg(G,0,1,6);pfeil(G,3.38,1.5,1,0,INK,.24);pfeil(G,-.42,1.5,1,0,INK,.24)},.7)},
 mauern(G){const P=[[0,0],[0,1],[0,2],[1,2],[1,1],[1,0]];mw(G,P);gr(G);G.ln(1,0,1,2,.17,fb(RO,INK));zahlen(G,P)},
 luecken(G){const P=[[0,1],[0,0],[1,0],[2,0],[2,1],[2,2],[1,2]];mw(G,P);cells(G,3,3,[[1,1],[0,2]],DARK);gr(G);zahlen(G,P)},
 ring(G){G.at(0,.5,()=>{const P=[[0,0],[1,0],[2,0],[2,1],[1,1],[0,1]];mw(G,P,{zu:1});gr(G,3,2);zahlen(G,P)})},
 zwei(G){const A=[[0,0],[1,0],[2,0],[2,1]],C=[[1,1],[0,1],[0,2],[1,2],[2,2]];cells(G,3,3,C,fb(VIL,"#d6d6d6"));if(BUNT)cells(G,3,3,A,GOL);mw(G,A);linie(G,C.map(([x,y])=>[x+.5,y+.5]),{c:WHITE,w:.2});gr(G);zahlen(G,A);zahlen(G,C)},
 springer(G){const P=[[0,2],[1,0],[2,2]];linie(G,[[.5,2.5],[.5,.5],[1.5,.5]],{c:"#c4c4c4",w:.12});linie(G,[[1.5,.5],[2.5,.5],[2.5,2.5]],{c:"#c4c4c4",w:.12});gr(G);zahlen(G,P)},
 wegweiser(G){gr(G);const A=(x,y,n,a,b)=>{dg(G,x+.14,y+.14,n,{z:.54});if(a||b)pfeil(G,x+.26,y+.26,a,b,DARK,.2)};A(0,0,1,1,0);A(2,0,2,0,1);A(2,2,3,-1,0);A(0,2,4)}};
// ---- Gewichte: two columns, two rows. sol: 0, 1, 2 weights
const kw=(G,o)=>G.at(0,0,()=>G.at(.72,.72,()=>{for(const i of o.mul||[])G.re(i%2,i/2|0,1,1,{f:LITE});grid(G,0,0,2,2,{w:.035,frame:.06});for(const i of o.mul||[])G.tx(i%2+.96,(i/2|0)+.2,"×2",.3,{a:"e",b:1});
  const H=(t,x,y)=>t===""?G.re(x-.25,y-.25,.5,.5,{s:INK,w:.04}):G.tx(x,y,String(t).replace("-","−"),.48,{c:DARK,b:t<0}),S=(t,x,y)=>{G.ci(x,y,.36,{f:WHITE,s:INK,w:.045});G.tx(x,y,String(t),String(t).length>1?.38:.48,{b:1})};
  o.c.forEach((t,i)=>H(t,i+.5,-.38));o.r.forEach((t,j)=>H(t,-.38,j+.5));o.R.forEach((t,j)=>S(t,2.46,j+.5));o.C.forEach((t,i)=>S(t,i+.5,2.46));
  o.s.forEach((n,i)=>{const x=i%2+.5,y=(i/2|0)+.5;if(n===2){G.ci(x-.17,y,.23,{f:INK});G.ci(x+.17,y,.23,{f:INK,s:WHITE,w:.04})}else if(n)G.ci(x,y+(o.mul&&o.mul.includes(i)?.12:0),.28,{f:INK})})}),3/3.56);
const kakurasu={
 eigen:G=>kw(G,{c:[7,12],r:[4,9],s:[1,1,0,1],R:[19,12],C:[4,13]}),
 gegen:G=>kw(G,{c:[-2,5],r:[3,1],s:[1,1,0,1],R:[3,5],C:[3,4]}),
 verdeckt:G=>kw(G,{c:[1,2],r:[1,2],s:[1,1,0,1],R:[3,"?"],C:["?",3]}),
 geheim:G=>kw(G,{c:[2,""],r:["",2],s:[1,1,0,1],R:[3,1],C:[1,3]}),
 schwer:G=>kw(G,{c:[1,2],r:[1,2],s:[1,1,0,1],mul:[1],R:[5,2],C:[1,4]}),
 abstand(G){cells(G,3,3,[[1,0],[0,1],[2,1],[1,2]]);gr(G);G.ci(1.5,1.5,.3,{f:INK});G.ci(2.5,.5,.3,{f:INK});for(const[x,y]of[[1.5,.5],[.5,1.5],[2.5,1.5],[1.5,2.5]])kreuz(G,x,y,.18)},
 stapel:G=>kw(G,{c:[1,2],r:[1,2],s:[2,0,0,1],R:[2,2],C:[2,2]}),
 farben(G){feld(G,4.5,3,()=>G.at(.75,1.1,()=>{grid(G,0,0,2,1,{w:.04,frame:.07});G.ci(.5,.5,.29,BUNT?{f:GO}:{f:WHITE,s:INK,w:.09});G.ci(1.5,.5,.32,{f:fb(VI,"#777777")});["1","2"].forEach((t,i)=>G.tx(i+.5,-.4,t,.52,{c:DARK}));G.tx(-.42,.5,"1",.52,{c:DARK});G.ci(2.5,.5,.4,{f:fb(GOL,WHITE),s:INK,w:.05});G.tx(2.5,.5,"1",.52,{b:1});G.ci(3.35,.5,.4,{f:fb(VIL,GREY),s:INK,w:.05});G.tx(3.35,.5,"2",.52,{b:1})}))}};
// ---- Brücken
const isl=(G,x,y,n,c)=>{G.ci(x,y,.42,{f:c||WHITE,s:INK,w:.055});G.tx(x,y,String(n),.56,{m:1})};
const br=(G,a,b,c,d,n=1)=>{const h=b===d;for(const k of({1:[0],2:[-.13,.13],3:[-.22,0,.22]})[n])G.ln(a+(h?0:k),b+(h?k:0),c+(h?0:k),d+(h?k:0),.07,INK)};
const fels=(G,x,y,r)=>G.po([[-1,.5],[-.75,-.35],[-.1,-.82],[.62,-.55],[1,.2],[.6,.74],[-.45,.8]].map(([a,b])=>[x+a*r,y+b*r]),{f:"#737373"});
const bruecken={
 baum(G){br(G,.5,.5,2.5,.5);br(G,.5,.5,.5,2.5);br(G,2.5,.5,2.5,2.5);G.ln(.92,2.5,2.08,2.5,.07,"#8b8b8b",[.16,.12]);isl(G,.5,.5,2);isl(G,2.5,.5,2);isl(G,.5,2.5,1);isl(G,2.5,2.5,1);kreuz(G,1.5,2.5)},
 netze(G){br(G,.45,.45,2.55,.45);br(G,.45,.45,.45,2.55,2);br(G,1.4,1.5,2.55,1.5);br(G,2.55,1.5,2.55,2.55);const g=fb(GOL,WHITE);isl(G,.45,.45,3,g);isl(G,2.55,.45,1,g);isl(G,.45,2.55,2,g);isl(G,1.4,1.5,1,fb(VIL,"#bdbdbd"));isl(G,2.55,1.5,2,fb(VIL,"#bdbdbd"));isl(G,2.55,2.56,1,fb(VIL,"#bdbdbd"))},
 felsen(G){br(G,.5,.6,.5,2.4);br(G,.5,2.4,2.5,2.4);br(G,2.5,.6,2.5,2.4);fels(G,1.5,.6,.36);isl(G,.5,.6,1);isl(G,2.5,.6,1);isl(G,.5,2.4,2);isl(G,2.5,2.4,2)},
 bojen(G){G.ci(1.5,1.5,.3,{f:WHITE,s:"#8b8b8b",w:.2});br(G,.5,1.5,2.5,1.5);isl(G,.5,1.5,1);isl(G,2.5,1.5,1)},
 maut(G){br(G,.55,.5,.55,2.5);br(G,2.45,.5,2.45,2.5);G.po([[1.5,.9],[2.1,1.5],[1.5,2.1],[.9,1.5]],{f:"#dcdcdc"});G.tx(1.5,1.5,"2",.62,{b:1});isl(G,.55,.5,1);isl(G,.55,2.5,1);isl(G,2.45,.5,1);isl(G,2.45,2.5,1)},
 schiffe(G){const s=(P,c)=>G.po(P.map(([a,b])=>[.6+a*1.35,2.3+b*1.35]),{f:c});linie(G,[[1.25,2.4],[2.55,2.4],[2.55,.45]],{c:"#777777",w:.07});G.po([[2.33,.5],[2.55,.12],[2.77,.5]],{f:"#777777"});s([[-.38,.1],[.4,.1],[.27,.33],[-.25,.33]],DARK);s([[.03,-.38],[.03,.04],[.32,.04]],"#9a9a9a");s([[-.04,-.28],[-.04,.04],[-.26,.04]],"#9a9a9a");br(G,.45,.9,1.75,.9);isl(G,.45,.9,1);isl(G,1.72,.9,1);G.ln(0,.05,3,.05,.06,INK)},
 drei(G){br(G,.5,1.5,2.5,1.5,3);isl(G,.5,1.5,3);isl(G,2.5,1.5,3)},
 kreuz(G){br(G,1.5,.45,1.5,2.55);br(G,.45,1.5,2.55,1.5);isl(G,1.5,.45,1);isl(G,1.5,2.55,1);isl(G,.45,1.5,1);isl(G,2.55,1.5,1)},
 diag(G){for(const k of[-.09,.09])G.ln(.5+k,.5-k,2.5+k,2.5-k,.07,INK);br(G,2.5,.5,2.5,2.5);isl(G,.5,.5,2);isl(G,2.5,.5,1);isl(G,2.5,2.5,3)},
 frage(G){br(G,.95,2,.95,.45);br(G,.95,2,2.55,2,2);isl(G,.95,.45,1);isl(G,2.55,2,2);G.ci(.95,2,.6,{f:INK});G.tx(.95,2,"?",.85,{b:1,c:WHITE})},
 gross(G){br(G,.5,.6,.5,2.5);br(G,2.5,.6,2.5,2.5,2);G.re(.08,.18,2.84,.84,{f:WHITE,s:INK,w:.055,r:.42});G.tx(1.5,.6,"3",.6,{m:1});isl(G,.5,2.5,1);isl(G,2.5,2.5,2)},
 ring(G){G.re(.4,.4,2.2,2.2,{s:INK,w:.06});br(G,.95,1.5,.02,1.5);br(G,2.05,1.5,2.98,1.5);G.po([[.2,1.3],[.2,1.7],[-.08,1.5]],{f:INK});G.po([[2.8,1.3],[2.8,1.7],[3.08,1.5]],{f:INK});isl(G,.98,1.5,1);isl(G,2.02,1.5,1)}};
// ---- Rundweg
const pts=(G,w=3,h=3,r=.07)=>{for(let y=0;y<=h;y++)for(let x=0;x<=w;x++)G.ci(x,y,r,{f:INK})},rund=(G,P)=>linie(G,P,{zu:1}),LP=[[0,0],[3,0],[3,3],[1,3],[1,2],[0,2]];
const schaf=(G,x,y,k)=>G.at(x,y,()=>{const W=[[-.13,-.06],[.02,-.13],[.15,-.03],[-.05,.07],[.1,.08]];G.ln(-.06,.15,-.06,.3,.05,INK);G.ln(.1,.15,.1,.3,.05,INK);for(const[a,b]of W)G.ci(a,b,.12,{f:WHITE,s:INK,w:.04});for(const[a,b]of[...W,[0,0]])G.ci(a,b,.1,{f:WHITE});G.ci(-.25,-.06,.09,{f:INK})},k),wolf=(G,x,y,k)=>G.po([[-.27,-.28],[-.12,-.13],[.12,-.13],[.27,-.28],[.25,.04],[.06,.3],[-.06,.3],[-.25,.04]].map(([a,b])=>[x+a*k,y+b*k]),{f:DARK});
const slitherlink={
 station(G){pts(G);rund(G,LP);for(const[x,y]of[[2,0],[1,2],[3,2]])G.ci(x,y,.28,{f:fb("#f8d67c",WHITE),s:INK,w:.1})},
 bau(G){for(const[a,b,c,d]of[[0,3,1,3],[0,2,0,3],[1,1,2,1]])G.ln(a,b,c,d,.13,"#777777",[.16,.13]);pts(G);rund(G,LP)},
 tiere(G){pts(G);rund(G,[[0,0],[3,0],[3,2],[1,2],[1,1],[0,1]]);schaf(G,2.05,.95,1.9);wolf(G,.5,2.35,1.5)},
 perlen(G){pts(G);rund(G,LP);G.ci(3,1,.28,{f:INK});G.ci(1,2,.28,{f:WHITE,s:INK,w:.1});G.ci(0,0,.28,{f:WHITE,s:INK,w:.1})},
 gross(G){G.re(0,1,2,1,{f:LITE});pts(G);rund(G,[[0,1],[0,0],[3,0],[3,3],[2,3],[2,1]]);G.tx(1,1.5,"3",.72,{m:1})},
 waben(G){const r=.8,d=r*S3,P=[[1.5,.85],[1.5-d/2,.85+r*1.5],[1.5+d/2,.85+r*1.5]];P.forEach(([x,y])=>{wabe(G,x,y,r,{s:"#9a9a9a"})});linie(G,hexPts(...P[0],r),{zu:1});P.forEach(([x,y],i)=>G.tx(x,y,i?"1":"6",.72,{m:1}))},
 fliesen(G){const s=.82,e=s/Math.SQRT2,x=.15,y=.15,O=[[e,0],[e+s,0],[2*e+s,e],[2*e+s,e+s],[e+s,2*e+s],[e,2*e+s],[0,e+s],[0,e]].map(([a,b])=>[x+a,y+b]),A=O[3],B=O[4],n=[e,e],S=[A,B,[B[0]+n[0],B[1]+n[1]],[A[0]+n[0],A[1]+n[1]]];G.po(S,{s:"#9a9a9a",w:.05});linie(G,O,{zu:1});for(const p of[...O,...S])G.ci(p[0],p[1],.07,{f:INK});G.tx(x+e+s/2,y+e+s/2,"8",.8,{m:1});G.tx((S[0][0]+S[2][0])/2,(S[0][1]+S[2][1])/2,"1",.52,{m:1})},
 two(G){feld(G,4,4,()=>{pts(G,4,4,.08);rund(G,[[0,0],[4,0],[4,4],[2,4],[2,3],[0,3]]);rund(G,[[1,1],[3,1],[3,2],[1,2]])})}};
// ---- Gleise: the drawing of the game itself. m: tracks (1 up, 2 right, 4 down, 8 left)
const sr=(G,m,sp,o={})=>{const f=()=>SPIELE.senro.draw(G,{w:3,h:3,mode:sp[8]&&sp[8].l?"zwei":"",cols:o.c||[],rows:o.r||[],sv:m,giv:{},sp},1);if(o.c)G.at(-.05,-.05,f,3/3.72);else G.at(-.7,-.7,f)};
const U=[2,10,12,0,0,5,2,10,9],AB={0:{t:"end",s:"A"},6:{t:"end",s:"B"}},ste=s=>({t:"st",s});
const senro={
 bahnhof:G=>sr(G,U,{...AB,1:ste(1),5:ste(2),7:ste(3)}),fahrplan:G=>sr(G,U,{...AB,5:ste(3),7:ste(5)}),
 tunnel:G=>sr(G,[2,10,8,0,0,0,2,10,8],{0:{t:"end",s:"A"},2:{t:"tun",i:0},6:{t:"tun",i:0},8:{t:"end",s:"B"}}),
 kreuz:G=>sr(G,[0,4,0,2,15,12,0,3,9],{3:{t:"end",s:"A"},1:{t:"end",s:"B"},4:{t:"x"}}),
 weiche:G=>sr(G,[0,0,0,2,14,8,0,1,0],{3:{t:"end",s:"A"},5:{t:"end",s:"B"},7:{t:"end",s:"C"},4:{t:"sw"}}),
 zwei:G=>sr(G,[2,10,8,2,12,0,0,3,8],{0:{t:"end",s:"A"},2:{t:"end",s:"B"},3:{t:"end",s:"C",l:1},8:{t:"end",s:"D",l:1}}),
 kurven:G=>sr(G,U,AB,{c:[0,0,2],r:[1,0,1]}),luecken:G=>sr(G,U,AB,{c:[2,null,3],r:[3,null,3]})};
// ---- Schiffe
const schiff=(G,x,y,l,o={})=>o.v?G.re(x+.14,y+.12,.72,l-.24,{f:o.c||INK,r:.36}):G.re(x+.12,y+.14,l-.24,.72,{f:o.c||INK,r:.36});
const schiffe={
 riff(G){gr(G);fels(G,.5,.5,.38);fels(G,2.5,1.5,.38);schiff(G,0,2,2);schiff(G,2,0,1)},
 ring(G){G.clip(0,0,3,3,()=>{schiff(G,2,1,3);schiff(G,-2,1,3)});gr(G)},
 hidden(G){G.at(.72,.72,()=>{schiff(G,0,0,2);schiff(G,2,2,1);gr(G);["2","?","1"].forEach((t,i)=>G.tx(-.42,i+.5,t,.6,{b:1}));["1","?","1"].forEach((t,i)=>G.tx(i+.5,-.42,t,.6,{b:1}))},3/3.72*.995)},
 sonar(G){schiff(G,0,0,2);schiff(G,2,2,1);gr(G);G.ci(1.5,1.5,.4,{f:WHITE,s:INK,w:.05});G.tx(1.5,1.5,"3",.58,{b:1})},
 flow(G){schiff(G,2,0,2,{v:1});gr(G);pfeil(G,.5,.5,1,0,DARK,.32);pfeil(G,2.5,2.5,0,-1,DARK,.32)},
 tetris(G){G.re(.14,.12,.72,2.76,{f:INK,r:.36});G.re(.14,2.14,1.74,.72,{f:INK,r:.36});G.re(.3,2,.56,.7,{f:INK});gr(G)},
 colors(G){schiff(G,0,0,3,{c:fb(GO,INK)});schiff(G,1,2,2,{c:fb(VI,"#9a9a9a")});gr(G)},
 secret(G){schiff(G,0,.05,3);for(const[y,l]of[[1.05,2],[2.05,1]]){G.re(.12,y+.12,l-.24,.76,{s:"#777777",w:.05,r:.38,d:[.14,.11]});G.tx(l/2,y+.5,"?",.56,{b:1})}G.re(2.12,1.17,.76,.76,{s:"#777777",w:.05,r:.38,d:[.14,.11]});G.tx(2.5,1.55,"?",.56,{b:1});G.re(1.12,2.17,.76,.76,{s:"#777777",w:.05,r:.38,d:[.14,.11]});G.tx(1.5,2.55,"?",.56,{b:1})}};
// ---- Nonogramm: rows of five with their numbers. R: [[numbers],[cells]], a number is n or [n,colour]
const HN={rot:"#747474",gruen:"#3a3a3a",sand:"#c9c9c9",blau:"#3a3a3a"},hn=k=>fb(HC[k],HN[k]);
const nono=(G,R)=>feld(G,7.1,Math.max(R.length,4),()=>G.at(2,Math.max(0,(4-R.length)/2),()=>{R.forEach(([,c],y)=>c.forEach((k,x)=>k&&G.re(x,y,1,1,{f:k===1?INK:hn(k)})));grid(G,0,0,5,R.length,{w:.05,frame:.1});R.forEach(([n],y)=>n.forEach((q,i)=>{const[t,k]=Array.isArray(q)?q:[q],x=-.5-(n.length-1-i)*.92;if(k){G.re(x-.4,y+.1,.8,.8,{f:k===1?INK:hn(k),r:.12});G.tx(x,y+.5,String(t),.66,{b:1,c:k===1||HD.has(k)?WHITE:INK})}else G.tx(x,y+.5,String(t),.74,{b:1})}))}));
const hanjie={
 zwei:G=>nono(G,[[[[2,1],[2,"rot"]],[0,1,1,"rot","rot"]],[[[1,"rot"],[2,1]],["rot",0,1,1,0]],[[[3,"rot"]],[0,"rot","rot","rot",0]]]),
 bunt:G=>nono(G,[[[[1,"gruen"],[2,"sand"]],[0,"gruen","sand","sand",0]],[[[3,"rot"]],[0,"rot","rot","rot",0]],[[[2,"blau"],[1,"gruen"]],["blau","blau",0,"gruen",0]]]),
 frei:G=>nono(G,[[[3,1],[1,0,1,1,1]],[[2,1],[1,1,0,1,0]],[[2,1],[0,1,0,1,1]]]),
 luecke:G=>nono(G,[[["?",1],[1,1,1,0,1]],[[2,"?"],[1,1,0,1,0]],[["?"],[0,1,1,1,0]]]),
 mosaik(G){cells(G,3,3,[[0,0],[1,0],[1,1],[2,1],[2,2]],"#bdbdbd");gr(G);G.tx(1.5,1.5,"5",.72,{b:1})}};
// ---- Lampen
const lampe=(G,x,y,o={})=>{for(let a=0;a<8;a++){const t=a*Math.PI/4;G.ln(x+.29*Math.cos(t),y+.29*Math.sin(t),x+.41*Math.cos(t),y+.41*Math.sin(t),.06,INK)}G.ci(x,y,.21,{f:o.f||fb("#f2c04a",INK),s:INK,w:.06})},mauer=(G,x,y,n)=>{G.re(x,y,1,1,{f:DARK});if(n!=null)G.tx(x+.5,y+.5,String(n),.62,{b:1,c:WHITE})},raute=(G,x,y,f)=>G.po([[x,y-.27],[x+.27,y],[x,y+.27],[x-.27,y]],{f,s:INK,w:.05}),HELL="#e4e4e4";
const akari={
 rundum(G){cells(G,3,3,[[0,0],[1,0],[2,0],[0,1],[2,1],[0,2],[1,2],[2,2]],"#ededed");mauer(G,1,1,2);gr(G);lampe(G,.5,.5);lampe(G,2.5,2.5)},
 weit(G){feld(G,4,4,()=>{linie(G,[[.5,1],[.5,2.2]],{c:"#bdbdbd",w:.1});linie(G,[[1,.5],[3.1,.5]],{c:"#bdbdbd",w:.1});mauer(G,0,0,2);gr(G,4,4);lampe(G,3.5,.5);lampe(G,.5,2.5)})},
 dunkel(G){cells(G,3,3,[[0,0],[1,0],[2,0],[0,1],[0,2],[1,2],[2,2],[2,1]],HELL);G.re(1,1,1,1,{f:"#9a9a9a"});gr(G);moon(G,1.46,1.5,.27,WHITE);lampe(G,.5,.5);lampe(G,2.5,2.5)},
 doppel(G){cells(G,3,3,[[1,0],[0,1],[1,1]],HELL);linie(G,[[1.5,.9],[1.5,1.15]],{c:"#8b8b8b",w:.08});linie(G,[[.9,1.5],[1.15,1.5]],{c:"#8b8b8b",w:.08});gr(G);G.ci(1.5,1.5,.28,{f:WHITE,s:INK,w:.09});lampe(G,1.5,.5);lampe(G,.5,1.5)},
 zwei(G){gr(G);linie(G,[[.95,.5],[1.2,.5]],{c:"#8b8b8b",w:.08});linie(G,[[2.05,2.5],[1.8,2.5]],{c:"#8b8b8b",w:.08});const g=fb("#f2c04a",WHITE),v=fb(VI,"#8b8b8b");lampe(G,.5,.5,{f:g});raute(G,1.5,.5,g);lampe(G,2.5,2.5,{f:v});raute(G,1.5,2.5,v)},
 kurz(G){feld(G,5,5,()=>{cells(G,5,5,[[0,2],[1,2],[3,2],[4,2],[2,0],[2,1],[2,3],[2,4]],GREY);gr(G,5,5,{w:.04,frame:.1});G.at(2.5,2.5,()=>lampe(G,0,0),1.15);G.tx(3.5,2.5,"1",.66,{b:1});G.tx(4.5,2.5,"2",.66,{b:1})})},
 waben(G){const B=blume();B.forEach(([x,y],i)=>wabe(G,x,y,.58,{f:i?HELL:WHITE}));B.slice(1).forEach(([x,y])=>linie(G,[[1.5+(x-1.5)*.5,1.5+(y-1.5)*.5],[1.5+(x-1.5)*.95,1.5+(y-1.5)*.95]],{c:"#8b8b8b",w:.09}));lampe(G,1.5,1.5)},
 randlos(G){G.at(.45,.45,()=>{cells(G,3,3,[[0,1],[1,1],[2,1]],HELL);gr(G);linie(G,[[2.95,1.5],[3.3,1.5]],{c:"#8b8b8b",w:.09});pfeil(G,3.4,1.5,1,0,INK,.24);pfeil(G,-.42,1.5,1,0,INK,.24);linie(G,[[0,1.5],[.7,1.5]],{c:"#8b8b8b",w:.09});lampe(G,2.5,1.5)},.7)}};
// ---- Galaxien: a galaxy is a list of cells
const gal=(G,L,f)=>{const S=new Set(L.map(String));cells(G,3,3,L,f||"#dedede");return()=>L.forEach(([x,y])=>{if(!S.has([x-1,y]+""))G.ln(x,y,x,y+1,.1,INK);if(!S.has([x+1,y]+""))G.ln(x+1,y,x+1,y+1,.1,INK);if(!S.has([x,y-1]+""))G.ln(x,y,x+1,y,.1,INK);if(!S.has([x,y+1]+""))G.ln(x,y+1,x+1,y+1,.1,INK)})},st=(G,x,y,f,r=.3)=>G.po(star(x,y,r),{f:f||INK,s:INK,w:.05}),PLUS=[[1,0],[0,1],[1,1],[2,1],[1,2]];
const tentai={
 loch(G){const e=gal(G,PLUS);G.re(0,0,1,1,{f:"#3a3a3a"});gr(G);e();st(G,1.5,1.5);kreuz(G,2.5,2.5)},
 planet(G){const e=gal(G,[[0,0],[0,1],[1,1],[2,1],[2,2]]);gr(G);e();st(G,1.5,1.5);G.ln(.12,.64,.88,.36,.07,INK);G.ci(.5,.5,.22,{f:fb("#8fb7e0",WHITE),s:INK,w:.06})},
 gurt(G){const L=[[0,0],[0,1],[0,2]],e=gal(G,L),f=gal(G,[[1,0],[2,0],[1,1],[2,1]],"#f4f4f4");gr(G);e();f();G.ln(1,0,1,2,.14,WHITE);for(let i=0;i<7;i++)G.ci(1,.16+i*.28,.1,{f:DARK});st(G,.5,1.5);st(G,2,1)},
 groesse(G){const e=gal(G,PLUS);gr(G);e();G.ci(1.5,1.5,.38,{f:WHITE,s:INK,w:.06});G.tx(1.5,1.5,"5",.54,{b:1})},
 farbe(G){const a=gal(G,[[0,0]]),b=gal(G,[[1,1],[2,1]]),c=gal(G,[[1,0],[2,0]],WHITE),d=gal(G,[[0,1],[0,2]],WHITE);gr(G);a();b();c();d();const g=fb(GO,INK),v=fb(BL,WHITE);st(G,.5,.5,g);st(G,2,1.5,g);st(G,2,.5,v);st(G,.5,2,v)},
 paar(G){const e=gal(G,[[0,1],[1,1],[2,1],[2,0],[0,2]]);gr(G);e();G.ln(2.5,.5,2.5,1.5,.12,"#777777");G.ci(2.5,.5,.16,{f:"#777777"});G.ci(2.5,1.5,.16,{f:"#777777"});st(G,1.5,1.5)},
 waben(G){const B=blume(),on=[0,1,4,2,5];B.forEach(([x,y],i)=>wabe(G,x,y,.58,{f:on.includes(i)?"#d6d6d6":WHITE}));st(G,1.5,1.5)},
 achse(G){const e=gal(G,[[0,0],[2,0],[0,1],[1,1],[2,1],[1,2]]);gr(G);e();G.ln(1.5,.55,1.5,2.95,.07,INK,[.17,.11]);st(G,1.5,1.5,WHITE)}};
// ---- Spiegel
const sp=(G,x,y,a,o={})=>{const r=.37*Math.SQRT1_2*1.25;G.ln(x-r,y+(a?-r:r),x+r,y+(a?r:-r),.12,o.c||INK,o.d?[.15,.1]:null)},licht=(G,P,c)=>linie(G,P,{c:c||fb("#f0bf4c","#a5a5a5"),w:.12}),kri=(G,x,y,t,f)=>{const r=.3;G.po([[x-r*.6,y-r],[x+r*.6,y-r],[x+r,y-r*.35],[x,y+r],[x-r,y-r*.35]],{f:f||WHITE,s:INK,w:.055});t?G.tx(x,y-.03,t,.36,{b:1}):G.po([[x-r,y-r*.35],[x+r,y-r*.35]],{s:INK,w:.04,open:1})},eis=(G,x,y)=>{for(let k=0;k<3;k++){const a=k*Math.PI/3+Math.PI/6;G.ln(x-.32*Math.cos(a),y-.32*Math.sin(a),x+.32*Math.cos(a),y+.32*Math.sin(a),.08,fb(BL,DARK))}};
const kagami={
 zwei(G){gr(G);licht(G,[[0,1.5],[1.5,1.5],[1.5,0]],fb("#f0bf4c",INK));licht(G,[[3,1.5],[1.5,1.5],[1.5,3]],fb("#b893d6","#a5a5a5"));sp(G,1.5,1.5,0);kri(G,.5,1.5,"",fb("#f8d67c","#3a3a3a"));kri(G,2.5,1.5,"",fb("#b893d6","#c4c4c4"))},
 teiler(G){gr(G);licht(G,[[0,1.5],[3,1.5]]);licht(G,[[1.5,1.5],[1.5,0]]);G.ci(1.5,1.5,.42,{f:WHITE,s:INK,w:.05,d:[.14,.1]});sp(G,1.5,1.5,0,{d:1});pfeil(G,1.5,.45,0,-1,INK,.26);pfeil(G,2.55,1.5,1,0,INK,.26)},
 schatten(G){gr(G);licht(G,[[0,1.5],[1.5,1.5],[1.5,0]]);sp(G,1.5,1.5,0);eis(G,2.5,1.5);eis(G,.5,.5);pfeil(G,1.5,.4,0,-1,INK,.24)},
 reihe(G){gr(G);licht(G,[[0,2.5],[1.5,2.5],[1.5,.5],[3,.5]]);sp(G,1.5,2.5,0);sp(G,1.5,.5,0);kri(G,.5,2.5,"1");kri(G,1.5,1.5,"2");kri(G,2.5,.5,"3")},
 rand(G){G.at(.72,.72,()=>{gr(G);licht(G,[[0,1.5],[1.5,1.5],[1.5,.5],[3,.5]]);sp(G,1.5,1.5,0);sp(G,1.5,.5,0);["1","1","0"].forEach((t,i)=>G.tx(-.42,i+.5,t,.6,{b:1}));["0","2","0"].forEach((t,i)=>G.tx(i+.5,-.42,t,.6,{b:1}))},3/3.72)},
 randlos(G){G.at(.45,.45,()=>{gr(G);licht(G,[[1.5,2.6],[1.5,1.5],[3.3,1.5]]);licht(G,[[-.3,1.5],[.9,1.5]]);sp(G,1.5,1.5,0);pfeil(G,3.4,1.5,1,0,INK,.24);pfeil(G,-.42,1.5,1,0,INK,.24)},.7)},
 waben(G){wabe(G,1.5,1.5,1.45,{w:.06});for(let k=0;k<3;k++){const a=k*Math.PI/3,r=.85;G.ln(1.5-r*Math.cos(a),1.5-r*Math.sin(a),1.5+r*Math.cos(a),1.5+r*Math.sin(a),k===1?.17:.09,k===1?INK:"#9a9a9a",k===1?null:[.17,.12])}},
 setzen(G){G.at(0,.62,()=>{gr(G);licht(G,[[0,1.5],[1.5,1.5],[1.5,0]]);G.re(1.12,1.12,.76,.76,{f:WHITE,s:"#777777",w:.05,d:[.14,.1]});sp(G,1.5,1.5,0)},.79);G.at(.1,0,()=>{G.tx(0,.28,$t("noch 1×"),.42,{b:1,a:"s"});sp(G,2,.28,0)})},
 raeume(G){G.at(.6,.6,()=>{gr(G);licht(G,[[0,1.5],[1.5,1.5],[1.5,0]]);for(const[a,b,c,d]of[[1,0,1,1],[1,1,0,1],[2,0,2,2],[2,2,1,2],[1,2,1,3]])G.ln(a,b,c,d,.12,INK);sp(G,1.5,1.5,0);G.tx(-.36,1.5,"A",.6,{b:1});G.tx(1.5,-.38,"A",.6,{b:1})},.8)}};
// ---- Schaltkreis: s switch, b box, lamp of a box
const sch=(G,x,y,t,o={})=>{G.ci(x,y,.38,{f:WHITE,s:INK,w:.06});G.tx(x,y,String(t),.5,{b:1});if(o.l){G.ci(x+.36,y-.34,.21,{f:INK});G.tx(x+.36,y-.34,o.l,.28,{b:1,c:WHITE})}},bau=(G,x,y,t,o={})=>{G.re(x-.68,y-.38,1.36,.76,{f:o.f||(BUNT&&{UND:BLL,ODER:GRL,"NUR 1":ORL}[t])||WHITE,s:INK,w:.06,r:.13,d:o.d?[.15,.11]:0});if(t)baustein(G,x,y,t,t.length>4?.33:.38,1.24);if(o.p!=null)G.ci(x+.68,y-.38,.2,{f:o.p?INK:WHITE,s:INK,w:.05})},dr=(G,a,b,c,d,on)=>G.ln(a,b,c,d,on?.12:.05,on?fb("#d99a14",INK):"#777777"),punkt=(G,x,y)=>G.ci(x,y,.17,{f:INK,s:WHITE,w:.05});
const zweig=(G,t,a,b,o)=>{dr(G,.6,2.4,1.2,1,a);dr(G,2.4,2.4,1.8,1,b);sch(G,.6,2.45,a);sch(G,2.4,2.45,b);bau(G,1.5,.75,t,o)};
const denki={
 nicht(G){dr(G,1.5,2.4,1.5,1.5,1);dr(G,1.5,1.5,1.5,.5,0);sch(G,1.5,2.5,1);G.ci(1.5,1.5,.2,{f:INK});G.tx(1.5,.42,"0",.72,{b:1});G.tx(2.35,2.5,$t("an##Schalter"),.38,{c:DARK});G.tx(2.35,.42,$t("aus##Schalter"),.38,{c:DARK})},
 xor:G=>zweig(G,"NUR 1",1,0,{p:1}),
 mix(G){dr(G,.85,2.4,1.3,1.5);dr(G,2.15,2.4,1.7,1.5);dr(G,1.5,1.4,1.5,.5);bau(G,.72,2.55,"UND");bau(G,2.28,2.55,"ODER");bau(G,1.5,1.5,"NUR 1");punkt(G,1.5,.9);bau(G,1.5,.42,"UND")},
 zaehl(G){G.tx(1.5,.7,$t("2 an##Schalter"),.7,{b:1});[1,0,1].forEach((t,i)=>sch(G,.45+i*1.05,2,t))},
 paar(G){sch(G,.7,1.5,1,{l:"A"});sch(G,2.2,1.5,1,{l:"A"});G.tx(1.45,1.5,"=",.6,{b:1})},
 ring(G){linie(G,[[1.1,1.6],[.7,2.4],[-.02,2.4]],{w:.08});pfeil(G,.12,2.4,-1,0,INK,.26);pfeil(G,2.72,2.4,-1,0,INK,.26);sch(G,2.02,2.42,1);bau(G,1.5,1.2,"UND");G.ln(0,.4,0,2.05,.05,"#9a9a9a",[.13,.11]);G.ln(3,.4,3,2.05,.05,"#9a9a9a",[.13,.11])},
 offen:G=>zweig(G,"?",1,1,{p:1,d:1}),
 fehler(G){zweig(G,"UND",1,1,{p:0});linie(G,Array.from({length:40},(_,k)=>[1.52+1.12*Math.cos(k*Math.PI/20),.74+.68*Math.sin(k*Math.PI/20)]),{zu:1,w:.08,c:"#777777"})}};
// ---- Zehnerpaare
const band=(G,a,b,c,d)=>G.ln(a+.5,b+.5,c+.5,d+.5,.2,"#c9c9c9"),ueber=(G,t)=>G.tx(1.5,.45,t,.52,{b:1});
const to={
 summe(G){ueber(G,$t("Summe {a}",{a:12}));G.at(0,1.2,()=>{band(G,0,0,2,0);gr(G,3,1);dg(G,0,0,5);dg(G,2,0,7)})},
 mal(G){ueber(G,$t("Produkt {a}",{a:12}));G.at(0,1.2,()=>{band(G,0,0,2,0);gr(G,3,1);dg(G,0,0,3);dg(G,2,0,4)})},
 mauer(G){band(G,0,2,2,2);cells(G,3,3,[[1,0],[1,1]],DARK);gr(G);dg(G,0,0,4);dg(G,2,0,6);dg(G,0,2,3);dg(G,2,2,7)},
 schraeg(G){band(G,0,0,2,2);gr(G);dg(G,0,0,3);dg(G,2,2,7);dg(G,2,0,5);dg(G,0,2,1)},
 hex(G){const B=blume();B.forEach(([x,y])=>wabe(G,x,y,.58));for(const k of[1,2,3])G.ln(...B[k],...B[k+3],.2,"#c9c9c9");wabe(G,1.5,1.5,.58);G.ci(1.5,1.5,.05,{f:SOFT});B.slice(1).forEach(([x,y],i)=>G.tx(x,y,String([4,3,1,6,7,9][i]),.52,{m:1}))},
 rund(G){G.at(.45,1,()=>{G.ln(-.2,.5,.5,.5,.2,"#c9c9c9");G.ln(2.5,.5,3.2,.5,.2,"#c9c9c9");gr(G,3,1);dg(G,0,0,4);dg(G,1,0,8);dg(G,2,0,6);pfeil(G,3.36,.5,1,0,INK,.24);pfeil(G,-.36,.5,-1,0,INK,.24)},.7)},
 schluss(G){gr(G);dg(G,1,1,8);G.ci(1.5,1.5,.43,{s:INK,w:.07});dg(G,2,1,2);G.ln(.12,.88,.88,.12,.06,"#777777");G.ln(1.12,.88,1.88,.12,.06,"#777777");dg(G,0,0,4,{c:"#9a9a9a"});dg(G,1,0,6,{c:"#9a9a9a"})},
 einzel(G){G.at(0,.5,()=>{band(G,0,0,1,0);band(G,2,0,2,1);gr(G,3,2);dg(G,0,0,4);dg(G,1,0,6);dg(G,2,0,9);dg(G,2,1,1);G.re(.1,1.1,.8,.8,{f:WHITE,s:INK,w:.08,r:.12});dg(G,0,1,7)})}};
// ---- Zielzahl
const stein=(G,x,y,t,o={})=>{const w=o.w||.8;G.re(x-w/2,y-.4,w,.8,{f:o.f||WHITE,s:INK,w:.055,r:.14});G.tx(x,y,String(t),String(t).length>1?.44:.54,{b:1,c:o.c})},ziel=(G,y,t)=>{G.re(.05,y-.36,2.9,.72,{f:LITE,r:.14});G.tx(.25,y,$t("Ziel##Zahl"),.38,{a:"s"});G.tx(2.75,y,String(t),.52,{b:1,a:"e"})};
const kazu={
 alle(G){[2,3,4].forEach((n,i)=>stein(G,.5+i,.55,n,{f:INK,c:WHITE}));G.tx(1.5,1.52,"2 · 3 + 4",.48,{});ziel(G,2.45,10)},
 kurz(G){ziel(G,.45,20);["2 + 3 = 5","5 · 4 = 20"].forEach((t,i)=>{G.tx(.15,1.5+i*.85,String(i+1),.42,{b:1,a:"s"});G.tx(.65,1.5+i*.85,t,.42,{a:"s"})})},
 sperr(G){["+","−","·",":"].forEach((t,i)=>{const x=.75+(i%2)*1.5,y=.75+(i/2|0)*1.5;G.re(x-.55,y-.55,1.1,1.1,{f:i===1?"#dcdcdc":WHITE,s:i===1?"#8b8b8b":INK,w:.055,r:.18});G.tx(x,y,t,.8,{b:1,c:i===2?"#8b8b8b":INK})});G.ln(1.7,1.3,2.8,.2,.1,INK)},
 einmal(G){["+","−","·",":"].forEach((t,i)=>{const x=.75+(i%2)*1.5,y=.75+(i/2|0)*1.5;G.re(x-.6,y-.5,1.2,1,{s:INK,w:.055,r:.18});G.tx(x-.24,y,t,.66,{b:1});G.tx(x+.26,y,"1×",.36,{c:DARK})})},
 kette(G){stein(G,.55,.5,8,{f:INK,c:WHITE});G.tx(1.75,.5,$t("1. Ziel"),.36,{});pfeil(G,.55,1.35,0,1,INK,.3);stein(G,.55,2.3,8);G.tx(1.2,2.3,"+ 5 = 13",.42,{a:"s"})},
 gleich(G){[4,4,4,4].forEach((n,i)=>stein(G,.75+(i%2)*1.5,.75+(i/2|0)*1.5,n,{w:.8}))},
 zeichen(G){G.tx(.25,1.5,"3",.6,{b:1});G.re(.6,1.12,.7,.76,{s:INK,w:.055,r:.12});G.tx(.95,1.5,"·",.7,{b:1});G.tx(1.6,1.5,"4",.6,{b:1});G.tx(1.95,1.5,"= 12",.46,{b:1,a:"s"})}};
// ---- Rechenweg: T holds the nine cells, W the ways (lists of cells), drawn as light bands
const wegBand=(G,P,f)=>{for(const[w,c]of[[.78,INK],[.68,f||LITE]])G.po(P,{s:c,w,open:1,cap:1})},rw=(G,T,W,f)=>{gr(G);for(const L of W)wegBand(G,L.map(c=>[c%3+.5,(c/3|0)+.5]));f&&f();const on=new Set(W.flat());[...T].forEach((t,i)=>t!==" "&&dg(G,i%3,i/3|0,t,{z:.56,c:on.has(i)?INK:"#8b8b8b"}))},mau=(G,...L)=>L.forEach(l=>G.ln(...l,.17,fb(RO,INK)));
const keiro={
 mal(G){rw(G,"3×274=÷16",[[0,1,2,5,8]])},
 beide(G){rw(G,"1+3×2=285",[[0,1,2,5,4,3,6]])},
 verdeckt(G){rw(G,"5+?47=−18",[[0,1,2,5,8]])},
 mauern(G){rw(G,"4+172=−35",[[0,1,2,5,8]],()=>mau(G,[0,1,2,1],[2,1,2,2]))},
 luecken(G){rw(G,"2+37 =−45",[[0,1,2,5,8]],()=>G.re(1,1,1,1,{f:DARK}))},
 uebrig(G){rw(G,"6−2+7=314",[[0,1,2,5,8]],()=>G.ci(1.5,1.5,.4,{s:INK,w:.06,d:[.13,.1]}))},
 randlos(G){for(let i=1;i<3;i++){G.ln(i,0,i,3,.03,MID);G.ln(0,i,3,i,.03,MID)}for(const l of[[0,0,3,0],[3,0,3,3],[0,3,3,3],[0,0,0,3]])G.ln(...l,.06,INK,[.16,.12]);for(const[w,c]of[[.78,INK],[.68,LITE]]){for(const P of[[[1.5,.5],[3,.5]],[[0,.5],[.5,.5],[.5,2.5]]])G.po(P,{s:c,w,open:1});G.ci(1.5,.5,w/2,{f:c});G.ci(.5,2.5,w/2,{f:c})}[..."12+=7−348"].forEach((t,i)=>dg(G,i%3,i/3|0,t,{z:.56,c:[0,1,2,3,6].includes(i)?INK:"#8b8b8b"}))},
 waben(G){const Y=[1.5-S3/2,1.5,1.5+S3/2],P=[[.5,Y[1]],[1,Y[0]],[2,Y[0]],[2.5,Y[1]],[2,Y[2]],[1.5,Y[1]],[1,Y[2]]];P.forEach(([x,y])=>G.po(hexPts(x,y,1/S3),{s:"#6f6f6f",w:.035}));for(const[w,c]of[[.66,INK],[.56,LITE]])G.po(P.slice(0,5),{s:c,w,open:1,cap:1});P.forEach(([x,y],i)=>G.tx(x,y,"2+4=67−"[i],.5,{m:1,c:i<5?INK:"#8b8b8b"}))}};
// ---- Wasserstand: g names the tank of each of the nine cells, W the level (water stands in all cells from this row on), o: kind of filling
const becken=(G,g,W,o={})=>{const n=3,f={w:LITE,o:"#efefef",d:"#f4f4f4"};[...g].forEach((t,i)=>{const x=i%n,y=i/n|0,w=W[t];if(w==null||(o.fels||[]).includes(i))return;if((o.dampf||"").includes(t)){if(y<=w){G.re(x,y,1.01,1.01,{f:f.d});for(const a of[.3,.5,.7])G.po(Array.from({length:9},(_,k)=>[x+a+.06*Math.sin(k*Math.PI/4),y+.2+k*.075]),{s:"#9a9a9a",w:.05,open:1})}return}
    const h=y>=w?y===Math.ceil(w)&&w%1===0?y+.2:y:y+1>w&&y<w?w+.02:null;if(h==null)return;const top=!(y>w);G.po(top?[...welle(x,h,1,.08),[x+1,y+1],[x,y+1]]:[[x,y],[x+1.01,y],[x+1.01,y+1],[x,y+1]],{f:f.w});if(top)G.po(welle(x,h,1,.08),{s:"#6f6f6f",w:.08,open:1,cap:1})});
  for(let i=1;i<n;i++){G.ln(i,0,i,n,.03,MID);G.ln(0,i,n,i,.03,MID)}[...g].forEach((t,i)=>{const x=i%n,y=i/n|0;if(x<2&&g[i+1]!==t)G.ln(x+1,y,x+1,y+1,.1,INK);if(y<2&&g[i+n]!==t)G.ln(x,y+1,x+1,y+1,.1,INK)});G.re(0,0,n,n,{s:INK,w:.1})};
const mitZahl=(G,g,W,Z,o)=>G.at(.75,.375,()=>{becken(G,g,W,o);Z.forEach((t,j)=>t!==""&&G.tx(-.5,j+.5,String(t),String(t).length>1?.56:.72,{b:1}))},.75);
const suiso={
 verdeckt(G){mitZahl(G,"aabacbacc",{a:1,b:1,c:2},["?",2,"?"])},
 daneben(G){G.at(0,.75,()=>{for(let i=0;i<3;i++)i&&(G.re(i,0,1.01,1,{f:LITE}),G.po(welle(i,.22,1,.08),{s:"#6f6f6f",w:.08,open:1,cap:1}));gr(G,3,1);G.tx(.62,1.75,"1",.72,{b:1,c:DARK});G.tx(1.5,1.75,$t("oder"),.36,{});G.tx(2.38,1.75,"3",.72,{b:1,c:DARK})})},
 fels(G){becken(G,"aaaaaaaaa",{a:1},{fels:[4]});for(const l of[[1,1.2,1,2],[2,1.2,2,2],[1,2,2,2]])G.po([l.slice(0,2),l.slice(2)],{s:"#6f6f6f",w:.08,open:1,cap:1});G.po([[1.12,1.78],[1.1,1.5],[1.26,1.3],[1.52,1.15],[1.78,1.22],[1.9,1.5],[1.86,1.8],[1.5,1.88]],{f:DARK})},
 halb(G){mitZahl(G,"aabaabaab",{a:1.5,b:2.5},["","1","2½"])},
 dampf(G){becken(G,"aabaabaab",{a:1,b:1},{dampf:"a"})},
 oel(G){becken(G,"aaaaaaaaa",{a:2});G.po([...welle(.05,1.2,2.9,.08,3),...welle(.05,2.09,2.9,.08,3).reverse()],{f:"#efefef"});G.po(welle(.05,1.2,2.9,.08,3),{s:"#9a9a9a",w:.08,open:1});G.po(welle(.05,2.2,2.9,.08,3),{s:"#6f6f6f",w:.08,open:1});for(const[x,y,r]of[[.5,1.65,.13],[1.3,1.8,.1],[1.75,1.55,.12],[2.45,1.75,.13]])G.ci(x,y,r,{s:"#9a9a9a",w:.06})},
 rohr(G){becken(G,"aababbabb",{a:1,b:1});becken(G,"aababbabb",{a:1,b:1});rohr(G,1,2.42,1.7)},
 waben(G){const Y=[1.5-S3/2,1.5,1.5+S3/2],P=[[1,Y[0]],[2,Y[0]],[.5,Y[1]],[1.5,Y[1]],[2.5,Y[1]],[1,Y[2]],[2,Y[2]]];P.slice(2).forEach(([x,y],i)=>i<3?G.po([...welle(x-.5,y-.1,1,.08),[x+.5,y+.2887],[x,y+.5774],[x-.5,y+.2887]],{f:LITE}):G.po(hexPts(x,y,1/S3),{f:LITE}));P.forEach(([x,y])=>G.po(hexPts(x,y,1/S3),{s:"#8b8b8b",w:.035}));P.slice(2,5).forEach(([x,y])=>G.po(welle(x-.5,y-.1,1,.08),{s:"#6f6f6f",w:.08,open:1,cap:1}));
  G.po([[0,1.2113],[.5,.9226],[.5,.3453],[1,.0566],[1.5,.3453],[2,.0566],[2.5,.3453],[2.5,.9226],[3,1.2113],[3,1.7887],[2.5,2.0774],[2.5,2.6547],[2,2.9434],[1.5,2.6547],[1,2.9434],[.5,2.6547],[.5,2.0774],[0,1.7887]],{s:INK,w:.1})}};
// ---- Binär
const ziff=(G,x,y,t,o={})=>dg(G,x,y,t,{z:.62,...o}),gl=(G,x,y,e)=>{G.ci(x,y,.24,{f:WHITE,s:DARK,w:.05});for(const d of[-.065,.065])G.ln(x-.12,y+d,x+.12,y+d,.05,DARK);if(!e)G.ln(x-.08,y+.15,x+.08,y-.15,.05,DARK)},schild=(G,x,y,t,z)=>{z=Math.min(z,.95/TW(t,1,"B"));const w=Math.max(TW(t,z,"B")+.2,z*1.3);G.re(x-w/2,y-z*.66,w,z*1.32,{f:WHITE,s:DARK,w:.05,r:z*.5});G.tx(x,y,t,z,{b:1,c:DARK})};
const takuzu={
 gleich(G){feld(G,2,2,()=>{gr(G,2,2);["1","1","","0"].forEach((t,i)=>t&&ziff(G,i%2,i/2|0,t));gl(G,1,.5,1);gl(G,1.5,1,0)})},
 gatter(G){G.at(0,1,()=>{gr(G,3,1);G.re(.06,.06,2.88,.88,{s:DARK,w:.05,r:.2});ziff(G,0,.03,"1");ziff(G,1,.03,"0");ziff(G,2,.03,"0");schild(G,1,.02,$t("UND"),.36);gl(G,2,.5,1)})},
 rechnen(G){G.at(0,.5,()=>{gr(G,3,2);G.re(.06,.06,2.88,1.88,{s:DARK,w:.05,r:.2});[..."101010"].forEach((t,i)=>dg(G,i%3+.06,(i/3|0)+.06,t,{z:.55}));schild(G,.14,.04,"7",.42)})},
 wechsel(G){G.at(0,1.25,()=>G.at(.98,0,()=>{G.tx(-.75,.5,"2",1.1,{b:1,c:DARK});grid(G,0,0,4,1,{w:.03,frame:.07});[..."1001"].forEach((t,i)=>ziff(G,i,0,t))},.5))},
 randlos(G){for(let i=1;i<3;i++){G.ln(i,0,i,3,.03,MID);G.ln(0,i,3,i,.03,MID)}for(const l of[[0,0,3,0],[3,0,3,3],[0,3,3,3],[0,0,0,3]])G.ln(...l,.07,INK,[.2,.15]);ziff(G,1,1,"1");ziff(G,2,1,"1");ziff(G,0,1,"0",{c:DARK});pfeil(G,2.7,.5,1,0,"#8b8b8b",.22);pfeil(G,.3,.5,1,0,"#8b8b8b",.22)},
 bloecke(G){feld(G,4,4,()=>{const b=[0,0,1,1,0,1,1,2,0,3,2,2,3,3,3,2];b.forEach((t,i)=>t%2&&cells(G,4,4,[[i%4,i/4|0]]));grid(G,0,0,4,4,{w:.035,frame:.09});b.forEach((t,i)=>{const x=i%4,y=i/4|0;if(x<3&&b[i+1]!==t)G.ln(x+1,y,x+1,y+1,.09,INK);if(y<3&&b[i+4]!==t)G.ln(x,y+1,x+1,y+1,.09,INK)});for(const[x,y,t]of[[0,0,"1"],[1,0,"0"],[0,1,"0"],[0,2,"1"]])ziff(G,x,y,t)})},
 fehler(G){G.at(0,.5,()=>{gr(G,3,2);[..."110"].forEach((t,i)=>i-1&&ziff(G,i,0,t));weg(G,1,0,"1");[..."011"].forEach((t,i)=>i&&ziff(G,i,1,t));weg(G,0,1,"0")})},
 waben(G){const Y=[1.5-S3/2,1.5,1.5+S3/2];[[1,Y[0],"1"],[2,Y[0],"0"],[.5,Y[1],"0"],[1.5,Y[1],"1"],[2.5,Y[1],"0"],[1,Y[2],"1"],[2,Y[2],"0"]].forEach(([x,y,t])=>{G.po(hexPts(x,y,1/S3),{s:"#6f6f6f",w:.04});G.tx(x,y,t,.52,{m:1})})}};
// ---- Bitmuster: rows of bits
const bits=(G,x,y,t,q,f=DARK)=>[...t].forEach((c,i)=>{G.re(x+i*q,y,q,q,{f:c==="1"?f:WHITE,s:INK,w:.035});G.tx(x+(i+.5)*q,y+q/2,c,q*.62,{b:1,c:c==="1"?WHITE:"#777777"})}),karte=(G,x,y,c,o={})=>{G.re(x-.5,y-.36,1,.72,{f:o.leer?WHITE:LITE,s:INK,w:.045,r:.12,d:o.leer?[.13,.1]:0});c==="?"?G.tx(x,y,"?",.5,{b:1}):befehl(G,x,y,c,.74)};
const bitto={
 sperr(G){befehl(G,1.5,1.5,"M",2.3);G.ln(.35,2.5,2.65,.5,.16,fb(RO,INK))},
 kasten(G){karte(G,.65,.75,"I");karte(G,2.1,.75,"S2");karte(G,1.4,2.1,"P");G.tx(.5,2.1,"?",.6,{c:"#8b8b8b"});G.tx(2.3,2.1,"?",.6,{c:"#8b8b8b"})},
 luecke(G){[["M",.5],["?",1.5],["I",2.5]].forEach(([c,y])=>{karte(G,.6,y,c,{leer:c==="?"});for(let i=0;i<3;i++)G.re(1.25+i*.56,y-.28,.56,.56,{s:MID,w:.035})})},
 doppelt(G){bits(G,.4,.03,"0110",.55);bits(G,.4,.58,"1000",.55);karte(G,1.5,1.5,"S1",{});bits(G,.4,1.87,"1100",.55,"#8b8b8b");bits(G,.4,2.42,"0001",.55,"#8b8b8b")},
 zwischen(G){bits(G,.1,.1,"1100",.7);bits(G,.1,1.15,"0011",.7,"#6f6f6f");G.re(.02,1.07,2.96,.86,{s:"#6f6f6f",w:.07,r:.12});bits(G,.1,2.2,"0100",.7)},
 maske(G){bits(G,.1,.1,"0110",.7,"#6f6f6f");bits(G,.1,1.05,"1100",.7);G.tx(1.5,2.03,$t("UND"),.36,{b:1});bits(G,.1,2.27,"0100",.7,"#8b8b8b")},
 zahl(G){["4","2","1"].forEach((t,i)=>G.tx(.5+i,.35,t,.5,{c:DARK}));bits(G,0,.7,"101",1);G.tx(1.5,2.4,"4 + 1 = 5",.56,{b:1})},
 quad(G){[..."110010000"].forEach((c,i)=>G.re(.1+i%3*.62,.1+(i/3|0)*.62,.62,.62,{f:c==="1"?DARK:WHITE,s:INK,w:.035}));befehl(G,2.45,2.45,"T",1.15);pfeil(G,2.45,.95,0,1,INK,.32)}};
// ---- Auftrieb, Schräglage, Virenschutz: small boards, drawn like the puzzles themselves
const fe=(G,x,y,v,o)=>v==="O"?ballon(G,x+.5,y+.5,o):v==="X"?brocken(G,x+.5,y+.5,o):v==="#"?balken(G,x+.5,y+.5):v==="="?netz(G,x+.5,y+.5):0;
const luft=(G,w,R,V,o={})=>{V.forEach((z,y)=>[...z].forEach((v,x)=>v==="#"||v==="="?fe(G,x,y,v):0));grid(G,0,0,w,V.length,{w:.03,frame:.08});R.forEach((z,y)=>[...z].forEach((r,x)=>{if(x<w-1&&z[x+1]!==r)G.ln(x+1,y,x+1,y+1,.09,INK);if(R[y+1]&&R[y+1][x]!==r)G.ln(x,y+1,x+1,y+1,.09,INK)}));V.forEach((z,y)=>[...z].forEach((v,x)=>v==="O"||v==="X"?fe(G,x,y,v,o.a&&o.a(x,y,v)):0))};
const fusen={
 verdeckt(G){G.at(.92,0,()=>luft(G,2,["ab","ab","ab"],["OO","..","XX"]));["2","?","0"].forEach((t,y)=>G.tx(.5,y+.5,t,.6,{b:1,c:t==="?"?"#777777":fb("#6b3f96",INK)}))},
 summe(G){G.at(.96,0,()=>luft(G,2,["ab","ab","ab"],["OO","..","XX"]));["2","0","2"].forEach((t,y)=>G.tx(.5,y+.5,t,.6,{b:1}))},
 oder(G){luft(G,3,["aab","abb","acc"],["O..","...",".X."]);fe(G,2,0,"O")},
 doppelt(G){luft(G,3,["aaa","aaa","aaa"],["O.O","...","X.X"])},
 netz(G){luft(G,3,["aaa","aaa","aaa"],["...","=.=","O.."]);pfeil(G,2.5,.5,0,1,"#777777",.3);fe(G,2,2,"X")},
 abstand(G){luft(G,3,["aaa","aaa","aaa"],["OX.","...","..."]);kreuz(G,1,.5,.26);fe(G,2,2,"X")},
 wind(G){luft(G,3,["aaa","aaa","aaa"],["..O",".OO","..."],{a:()=>({a:1})});pfeil(G,.5,2.5,1,0,fb(VI,DARK),.32)},
 welt(G){G.re(1,0,1,3,{f:fb(BLL,LITE)});luft(G,3,["abc","abc","abc"],["OXO","...","XOX"],{a:x=>({a:x===1?2:0})});pfeil(G,1.5,1.5,0,1,fb(BL,DARK),.26)}};
// Z: corners with a number [x, y, kind, off by, colour]. The number itself is counted
const strich=(G,mode,w,h,sol,Z,o={})=>{const e=eng("naname"),b=e.board(mode,w,h),at=(x,y)=>b.V.findIndex(v=>Math.abs(v.x-x)<.02&&Math.abs(v.y-y)<.02);b.col=o.col;const p={mode,w,h,sol,giv:sol.map(()=>null),N:Z.map(([x,y,k,d,c])=>{const v=at(x,y);return[v,k==="s"?d:e.deg(b,sol,v,c)+(d||0),k||"n",c]}),col:o.col,grp:o.grp,sy:o.sy&&o.sy.map(([x,y,j])=>[at(x,y),j])},f=SPIELE.naname.foot(mode,[w,h]);feld(G,...f,()=>SPIELE.naname.draw(G,p,1))};
const naname={
 farben(G){strich(G,"farben",2,2,[0,1,1,0],[[1,1,"n",0,0]],{col:[0,1,1,0]})},
 daneben(G){strich(G,"daneben",2,2,[0,1,1,1],[[1,1,"l",-1]])},
 laenge(G){strich(G,"laenge",3,3,[1,0,1,0,1,0,1,1,1],[[1,2,"s",3]])},
 ziele(G){strich(G,"ziele",2,2,[0,1,0,0],[],{sy:[[0,0,0],[2,2,0],[0,1,1],[1,2,1]]})},
 luecken(G){strich(G,"luecken",3,3,[0,2,1,1,0,2,2,1,0],[])},
 koppeln(G){strich(G,"koppeln",3,3,[0,1,1,1,0,1,1,1,0],[],{grp:[[0,8],[2,6]]})},
 rundum(G){strich(G,"rundum",3,3,[0,1,0,1,1,1,0,1,1],[[0,1],[0,2]])},
 rauten(G){const e=eng("naname"),b=e.board("rauten",2,2),s=e.fill(b,e.rng(7)),C=[...b.V].filter(v=>v.t.length>2).slice(0,3);strich(G,"rauten",2,2,s,C.map(v=>[v.x,v.y]))}};
const netzwerk=(G,mode,R,o={})=>{const q=[...R.join("")],p={mode,n:R.length,K:q.map(c=>({"#":1,P:2,V:3,W:4})[c]||0),L:q.flatMap((c,i)=>c==="F"?[i]:[]),pur:1,...(R.join("").includes("t")?{T:q.map(c=>c==="t"?1:0)}:{}),...o};p.k=p.L.length;const n=p.n,ra=mode==="rand"?1:0;feld(G,mode==="waben"?3:n+.86*ra,mode==="waben"?S3+1.1547:n+.8*ra,()=>SPIELE.boheki.draw(G,p,1))};
const boheki={
 rand(G){netzwerk(G,"rand",["V.#","..F","#FP"])},
 tabu(G){netzwerk(G,"tabu",["V#P","tF.","#.t"])},
 zwei(G){netzwerk(G,"zwei",["V.F","#F.","F.W"])},
 ecke(G){netzwerk(G,"ecke",["..#P",".VF.","#FF.","P..."])},
 umbau(G){netzwerk(G,"umbau",["V.F","#F.","..P"],{W:[2,7],mv:1})},
 waben(G){netzwerk(G,"waben",["",""],{K:[3,0,1,0,1,0,2],L:[3,5]})},
 leitung(G){netzwerk(G,"leitung",["","",""],{K:[3,0,2,0,0,0,0,0,2],L:[4],J:[[.05,.1],[-.1,-.05],[0,.1],[.1,0],[0,.05],[-.05,-.1],[0,-.1],[.1,.05],[0,0]],E:[[0,1],[0,3],[1,4],[3,4],[4,5],[4,7],[2,5],[5,8],[7,8],[3,6]]})}};
// Stausee: a valley z without numbers. Magnete: tiles [x, y, dx, dy, pole]
const tal=(G,mode,z,o={})=>{const n=z.length,h=o.h||Math.max(...z),p={mode,n,h,z,b:o.b||z.map(()=>0),w:o.w||[0,0],d:o.d||[],bo:z.map((_,i)=>(o.bo||{})[i]??null),st:Array(h).fill(0),wa:Array(h).fill(0),co:z.map(()=>null),su:null,pur:1};feld(G,n+(o.w?.6:0),h+.2,()=>SPIELE.damu.draw(G,p,1))};
const damu={
 verdeckt(G){G.at(.84,.42,()=>tal(G,"classic",[3,1,2]),.7);["1","?","3"].forEach((t,y)=>G.tx(.44,y*.656+.75,t,.56,{b:1,c:t==="?"?"#777777":INK}))},
 summe(G){G.at(.84,.42,()=>tal(G,"classic",[3,1,2]),.7);["1","3","3"].forEach((t,y)=>G.tx(.44,y*.656+.75,t,.56,{b:1}))},
 boote(G){tal(G,"boote",[2,0,2],{bo:{1:1},h:3})},
 nachbarn(G){tal(G,"nachbarn",[3,1,2])},
 fels(G){tal(G,"fels",[3,1,3],{b:[2,1,1]})},
 mauer(G){tal(G,"mauer",[0,1,0],{w:[3,2],h:3})},
 abfluss(G){tal(G,"abfluss",[3,0,2],{d:[1]})},
 trocken(G){tal(G,"trocken",[2,0,2],{h:3})}};
const jishaku={
 verdeckt(G){G.at(.9,0,()=>{magnet(G,.5,.5,1,0,1);magnet(G,.5,1.5,1,0,2);magnet(G,.5,2.5,1,0,0)});["1","?","0"].forEach((t,y)=>G.tx(.44,y+.5,t,.6,{b:1,c:t==="?"?"#777777":INK}))},
 ladung(G){G.at(.9,0,()=>{magnet(G,.5,.5,0,1,1);magnet(G,1.5,.5,1,0,0);magnet(G,1.5,1.5,0,1,1)});G.re(0,0,.88,3,{f:WHITE});G.re(2.92,-.1,1,3.2,{f:WHITE});["+1","0","−1"].forEach((t,y)=>G.tx(.42,y+.5,t,.56,{b:1}))},
 lang(G){magnet(G,.5,.5,2,0,1);magnet(G,.5,1.5,2,0,0);magnet(G,.5,2.5,2,0,2)},
 eisen(G){mutterE(G,1.5,1.5,1.15);magnet(G,.5,.5,0,1,2);magnet(G,1.5,.5,1,0,0);magnet(G,2.5,1.5,0,1,0);magnet(G,.5,2.5,1,0,0)},
 schraeg(G){magnet(G,.5,.5,1,0,1);magnet(G,2.5,1.5,0,1,2);magnet(G,.5,2.5,1,0,0);G.ln(1.5,.5,2.5,1.5,.11,fb(RO,DARK))},
 kette(G){magnet(G,.5,.5,1,0,1);magnet(G,1.5,1.5,1,0,1);magnet(G,.5,2.5,1,0,0);G.ln(1.5,.84,1.5,1.16,.16,INK)},
 randlos(G){G.clip(0,.5,3,2,()=>{magnet(G,.5,1,-1,0,1);magnet(G,3.5,1,-1,0,1);magnet(G,1.5,1,0,1,0);magnet(G,.5,2,-1,0,2);magnet(G,3.5,2,-1,0,2)});for(const x of[.03,2.97])G.ln(x,.4,x,2.6,.05,"#8b8b8b",[.16,.12])},
 waben(G){const d=.866;const o={hx:1};magnet(G,.5,.6,1,0,1,o);magnet(G,1,.6+d,-.5,d,0,o);magnet(G,2,.6+d,-.5,d,1,o)}};
return{damu,jishaku,fusen,naname,boheki,takuzu,bitto,suiso,keiro,sudoku,kakuro,skyline,michi,kakurasu,bruecken,slitherlink,senro,schiffe,hanjie,akari,tentai,kagami,denki,to,kazu}})();
// In colour the greys of a picture become the colours that the puzzle itself has. "*": the whole game
const MF={sudoku:{"*":{"#c9c9c9":GOL,"#e0e0e0":GOL,"#e6e6e6":GOL}},skyline:{sonne:{"#777777":VI},platz:{"#e0e0e0":GOL},diag:{"#e0e0e0":GOL}},michi:{"*":{"#c4c4c4":"#f2c45a"},wegweiser:{"#4a4a4a":BL}},
  kakurasu:{schwer:{"#e0e0e0":GOL},abstand:{"#e0e0e0":GOL}},bruecken:{bojen:{"#8b8b8b":RO},maut:{"#dcdcdc":"#f8d67c"},schiffe:{"#4a4a4a":BL}},slitherlink:{bau:{"#777777":RO},gross:{"#e0e0e0":GOL}},schiffe:{flow:{"#4a4a4a":BL}},
  hanjie:{mosaik:{"#bdbdbd":"#f6d88a"}},akari:{"*":{"#e4e4e4":GOL,"#ededed":GOL,"#c9c9c9":GOL,"#bdbdbd":"#f0bf4c"},dunkel:{"#e4e4e4":GOL,"#9a9a9a":VI}},tentai:{"*":{"#dedede":GOL,"#d6d6d6":GOL,"#f4f4f4":BLL},paar:{"#dedede":GOL,"#777777":BL},gurt:{"#dedede":GOL,"#f4f4f4":BLL,"#4a4a4a":"#80573a"}},
  to:{"*":{"#c9c9c9":"#f6d88a"}},kazu:{"*":{"#e0e0e0":GOL}},keiro:{"*":{"#e0e0e0":GOL}},
  takuzu:{"*":{"#4a4a4a":BL,"#e0e0e0":GOL},wechsel:{"#4a4a4a":BL},randlos:{},fehler:{}},bitto:{"*":{"#e0e0e0":GOL,"#6f6f6f":BL,"#8b8b8b":GO}},
  suiso:{"*":{"#e0e0e0":"#b9d6f0","#6f6f6f":BL,"#efefef":GOL,"#9a9a9a":"#b07a10"},dampf:{"#e0e0e0":"#b9d6f0","#6f6f6f":BL,"#f4f4f4":VIL,"#9a9a9a":VI},fels:{"#e0e0e0":"#b9d6f0","#6f6f6f":BL,"#4a4a4a":ROCK}}};
const motiv3=(G,g,v,x,y,w)=>{const f=MOT[g][v];if(!f)return bildVon(G,g,v,x,y,w,w,0);const n=G.o.length,t=BUNT&&MF[g]&&(MF[g][v]||MF[g]["*"]);G.at(x,y,()=>f(G),w/3);if(t)for(const o of G.o.slice(n))o.forEach((c,i)=>{if(t[c])o[i]=t[c]})};
// The example puzzle of a variant, in the middle of a room w x h
const bildVon=(G,g,v,x,y,w,h,sol)=>{const b=BEISPIEL[g][v],D=SPIELE[g],s=D.sz(v)[b[0]],f=D.foot(v,s),k=Math.min(w/f[0],h/f[1]);G.at(x+(w-f[0]*k)/2,y+(h-f[1]*k)/2,()=>D.draw(G,b[1],sol,v,s),k)};
