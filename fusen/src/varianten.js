// ---- Game types and drawing of the board ----
// n: name, d: short line in the list, r: rule at the top of the help
const MD={
  classic:{n:$t("Klassisch"),d:$t("In jeden Raum kommen ein Ballon und ein Stein"),r:""},
  daily:{n:$t("Tagesrätsel"),d:$t("Jeden Tag ein neues Rätsel"),r:$t("Jeden Tag ein neues Rätsel in Größe Mittel, die Spielvariante wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie.")},
  verdeckt:{n:$t("Verdeckte Zahlen"),d:$t("Einige Zahlen am Rand fehlen"),r:$t("Ein Fragezeichen verrät seine Zahl nicht. Die übrigen Zahlen reichen für genau eine Lösung.")},
  summe:{n:$t("Eine Summe"),d:$t("Eine Zahl für Ballons und Steine zusammen"),r:$t("Jede Zeile hat nur eine Zahl. Sie zählt Ballons und Steine zusammen.")},
  oder:{n:$t("Entweder oder"),d:$t("Jeder Raum hat nur einen Ballon oder einen Stein"),r:$t("In jeden Raum kommt nur eines von beiden, ein Ballon oder ein Stein. Was es ist, musst du herausfinden.")},
  doppelt:{n:$t("Doppelte Ladung"),d:$t("Zwei Ballons und zwei Steine in jedem Raum"),r:$t("In jeden Raum kommen genau zwei Ballons und zwei Steine.")},
  netz:{n:$t("Netze"),d:$t("Ballons bleiben hängen, Steine fallen durch"),r:$t("In manchen Feldern hängt ein Netz. Ballons bleiben darunter hängen, Steine fallen durch das Netz hindurch.")},
  abstand:{n:$t("Abstand"),d:$t("Ballon und Stein berühren sich nie"),r:$t("Ein Ballon und ein Stein sind nie direkt nebeneinander oder übereinander, auch nicht über die Linie eines Raums hinweg. Über Eck dürfen sie sich berühren.")},
  wind:{n:$t("Seitenwind"),d:$t("Ballons treiben nach rechts statt nach oben"),r:$t("Der Wind treibt die Ballons nach rechts, bis sie an den Rand, einen Balken oder einen anderen Ballon stoßen. Darum stehen ihre Zahlen über den Spalten. Steine fallen wie immer nach unten.")},
  welt:{n:$t("Verkehrte Welt"),d:$t("In blauen Spalten ist oben unten"),r:$t("In den blauen Spalten mit dem Pfeil ist alles umgekehrt: Dort sinken die Ballons nach unten, und die Steine steigen nach oben.")}};
// Order in the list and in the high scores: similar types together, from classic to exotic. [heading, types]
const GRP=[[$t("Original"),["classic","daily"]],[$t("Andere Zahlen"),["verdeckt","summe"]],[$t("Andere Räume"),["oder","doppelt"]],[$t("Neue Regeln"),["netz","abstand"]],[$t("Andere Kräfte"),["wind","welt"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
const SZ={klein:{n:$t("Klein"),w:6},mittel:{n:$t("Mittel##Größe"),w:8},gross:{n:$t("Groß"),w:10},mega:{n:$t("Mega"),w:12}},SZK=["klein","mittel","gross","mega"];
const szN=(m,z)=>SZ[z].w,szTx=(m,z)=>SZ[z].w+"×"+SZ[z].w,dimTx=p=>p.n+"×"+p.n;
// ---- State ----
// One value per cell: null open, 0 empty (cross), 1 balloon, 2 stone. p.val is the solution in the same form
const st0=p=>Array(p.N).fill(null),cntL=(p,l,val)=>l.c.reduce((a,i)=>a+(val[i%p.N]===(i<p.N?1:2)?1:0),0);
// Rooms that hold what they need
const roomLines=(p,r)=>p.mode==="oder"?[p.R[r]]:[p.R[2*r],p.R[2*r+1]],roomOk=(p,r,val)=>roomLines(p,r).every(l=>cntL(p,l,val)===l.s),roomsOf=(p,val)=>{let a=0;for(let r=0;r<p.k;r++)if(roomOk(p,r,val))a++;return a};
// needs: the cell that has to hold the same for v to stay in c (-1: edge, beam or net holds it), onTop: the cells that hang on c
const needs=(p,c,v)=>{const u=p.imp[c+(v===2?p.N:0)][0];return u==null?-1:u%p.N},onTop=(p,c,v)=>p.rev[c+(v===2?p.N:0)].map(i=>i%p.N);
function drop(p,s,c){const v=s[c];if(v!==1&&v!==2)return;s[c]=null;for(const q of onTop(p,c,v))if(s[q]===v)drop(p,s,q)}
function put(p,s,c,v){if(v===0){drop(p,s,c);s[c]=0;return}for(let q=c;q>=0&&s[q]!==v;q=needs(p,q,v)){drop(p,s,q);s[q]=v}}
// A balloon (v 1) let go in c flies on until something stops it, a stone (v 2) falls (Jo, 2026-12-31: no matter where in the column). Returns where it ends, -1: no room left. A balloon is no obstacle for a stone, it bursts
function goal(p,s,c,v){let t=-1;for(let q=c;q>=0&&s[q]!==v;q=needs(p,q,v))t=q;return t>=0&&(s[t]==null||s[t]===0||v===2&&s[t]===1)?t:-1}
// Lets v go in c and writes it into s. Returns null (no room) or {fly: [to, from, ms until it starts], pop: [cell, ms until it bursts]}
// A falling stone bursts every balloon it meets (Jo, 2026-12-31). With side wind the balloons that leaned on a burst one drift on
function letGo(p,s,c,v){const t=goal(p,s,c,v);if(t<0)return null;const w=[];for(let q=c;;q=needs(p,q,v)){w.push(q);if(q===t)break}
  if(v===1){const a=w.find(q=>!s[q])??t;s[t]=1;return{fly:[[t,a,0]],pop:[]}}
  const T=flyMs(p,c,t),D=w.length-1,pop=w.flatMap((q,i)=>s[q]===1?[[q,D?.8*T*Math.pow(Math.max(0,i-.9)/D,.62):0]]:[]),fly=[[t,c,0]];for(const[q]of pop)s[q]=null;s[t]=2;
  for(let q;pop.length&&(q=s.findIndex((x,i)=>x===1&&needs(p,i,1)>=0&&s[needs(p,i,1)]!==1&&!s.some((y,j)=>y===1&&j!==i&&(j/p.n|0)===(i/p.n|0)&&j>i&&needs(p,j,1)>=0&&s[needs(p,j,1)]!==1)))>=0;){s[q]=null;const g=goal(p,s,q,1),at=pop[pop.length-1][1];if(g<0)pop.push([q,at]);else{s[g]=1;if(g===q)break;fly.push([g,q,at])}}
  return{fly,pop}}
// Takes away c: the others that hang on it move up, so the last one of the stack is gone. Returns the moves [to, from]
function takeOut(p,s,c){const v=s[c],M=[];for(;;){const q=onTop(p,c,v).find(q=>s[q]===v);if(q==null)break;M.push([c,q]);c=q}s[c]=null;return M}
// From where a hint lets it go: a few free cells before c
function origin(p,s,c,v){let q=c;for(let i=0;i<4;i++){const n=onTop(p,q,v).find(a=>s[a]==null||s[a]===0);if(n==null)break;q=n}return q}
// How long it flies, in ms
const flyMs=(p,a,b)=>170+48*(Math.abs(a%p.n-b%p.n)+Math.abs((a/p.n|0)-(b/p.n|0)));
// ---- Drawing ----
// Everything in units of a cell. Margins: ox left, rx right, oy above
const wf=x=>(+x).toFixed(3),TX=(x,y,t,s,c,e)=>'<text x="'+wf(x)+'" y="'+wf(y+s*.355)+'" font-size="'+wf(s)+'" fill="'+c+'" '+(e||"")+">"+t+"</text>";
function geo(p,bare){const wd=p.mode==="wind",one=p.mode==="summe",ox=bare?0:wd?.12:.92,rx=bare?0:one?.12:.92,oy=bare?0:wd?1.5:.62;return{ox,rx,oy,W:p.n+ox+rx,H:p.n+oy+(bare?0:.06)}}
const dimOf=p=>{const g=p.g0||(p.g0=geo(p));return[g.W,g.H]};
const cellXY=(p,i,g)=>{g=g||p.g0||(p.g0=geo(p));return[g.ox+i%p.n,g.oy+(i/p.n|0)]};
// Balloon and stone with the left upper corner x, y. dir: where the balloon or stone wants to go
function balloon(x,y,o={}){const w=o.mini?.095:.06,a={d:180,r:90}[o.dir]||0;
  return'<g transform="translate('+wf(x+.5)+" "+wf(y+.5)+") rotate("+a+')"><path d="M0 .17q.09 .09 0 .19t0 .1" fill="none" stroke="var(--c-ba)" stroke-width="'+w*.75+'" stroke-linecap="round"/><path d="M0-.42C.2-.42 .29-.27 .29-.12C.29 .06 .13 .18 .05 .23H-.05C-.13 .18-.29 .06-.29-.12C-.29-.27-.2-.42 0-.42Z" fill="var(--c-bf)" stroke="var(--c-ba)" stroke-width="'+w+'" stroke-linejoin="round"/>'+(o.mini?"":'<path d="M-.15-.13Q-.14-.25-.04-.29" fill="none" stroke="var(--c-ba)" stroke-width=".045" stroke-linecap="round" opacity=".8"/>')+"</g>"}
function stone(x,y,o={}){const w=o.mini?.095:.06;
  return'<g transform="translate('+wf(x+.5)+" "+wf(y+.5)+") rotate("+(o.dir==="u"?180:0)+')"><path d="M-.35 .38Q-.4 .1-.27-.08L-.08-.25Q.06-.31 .19-.21L.33 .03Q.39 .2 .35 .38Z" fill="var(--fu-sf)" stroke="var(--fu-s)" stroke-width="'+w+'" stroke-linejoin="round"/>'+(o.mini?"":'<path d="M-.17 .02L-.03-.11M.17 .1l.05 .13" stroke="var(--fu-s)" stroke-width=".045" stroke-linecap="round" opacity=".7"/>')+"</g>"}
const X_=(x,y,k=1)=>'<path d="M'+wf(x-.1*k)+" "+wf(y-.1*k)+"l"+wf(.2*k)+" "+wf(.2*k)+"m0-"+wf(.2*k)+"l-"+wf(.2*k)+" "+wf(.2*k)+'" stroke="var(--fu-x)" stroke-width=".05" stroke-linecap="round" fill="none"/>';
const beam=(x,y,m)=>'<rect x="'+wf(x+.05)+'" y="'+wf(y+.05)+'" width=".9" height=".9" rx=".1" fill="var(--fu-r)"/>'+(m?"":'<path d="M'+wf(x+.09)+" "+wf(y+.34)+"l.25-.25M"+wf(x+.09)+" "+wf(y+.63)+"l.54-.54M"+wf(x+.12)+" "+wf(y+.89)+"l.77-.77M"+wf(x+.37)+" "+wf(y+.91)+"l.54-.54M"+wf(x+.66)+" "+wf(y+.91)+'l.25-.25" stroke="var(--fu-rl)" stroke-width=".035" opacity=".55"/><rect x="'+wf(x+.05)+'" y="'+wf(y+.05)+'" width=".9" height=".9" rx=".1" fill="none" stroke="var(--fu-rl)" stroke-width=".045"/>');
function net(x,y,m){let s="";for(const a of m?[.33,.67]:[.25,.5,.75])s+="M"+wf(x+a)+" "+wf(y+.06)+"v.88M"+wf(x+.06)+" "+wf(y+a)+"h.88";
  return'<rect x="'+wf(x+.06)+'" y="'+wf(y+.06)+'" width=".88" height=".88" rx=".12" fill="none" stroke="var(--fu-w)" stroke-width="'+(m?.09:.06)+'"/><path d="'+s+'" stroke="var(--fu-w)" stroke-width="'+(m?.07:.035)+'" opacity=".8"/>'}
const flipped=(p,c)=>!!(p.X.flip&&p.X.flip.includes(c%p.n));
// Which way a balloon (1) or stone (2) in cell c wants to go
const dirOf=(p,c,v)=>v===1&&p.mode==="wind"?"r":(v===1)===flipped(p,c)?"d":"u",thing=(p,c,v,x,y,mini)=>(v===1?balloon:stone)(x,y,{mini,dir:dirOf(p,c,v)});
// Where the number of a line stands: place, direction in which its line runs, side
function edgeOf(p,l){const g=p.g0||(p.g0=geo(p));return l.w===0&&p.mode==="wind"?[g.ox+l.y+.5,g.oy-.42,"t"]:l.w===1?[g.ox+p.n+.46,g.oy+l.y+.5,"r"]:[g.ox-.46,g.oy+l.y+.5,"l"]}
// val: what every cell shows. opt: mini, bare = without numbers, won, u = px per cell, err / hin: sets of cells (wrong, just set by a hint), an: balloons rise and stones fall at the start, fly: {cell: [from, ms since then]} on their way, pop: {cell: ms since the balloon there burst, negative: still to come}, x: more to draw, vb: view box
function boardSVG(p,val,opt={}){const mini=opt.mini,bare=mini||opt.bare,g=bare?geo(p,1):p.g0||(p.g0=geo(p)),n=p.n,N=p.N,done=opt.won,wd=p.mode==="wind",one=p.mode==="summe",xy=i=>cellXY(p,i,g);let s="",wl="",over="",k=0;for(const c in opt.pop||{}){const[x,y]=xy(+c),w=-Math.round(opt.pop[c]);over+='<g transform="translate('+wf(x+.5)+" "+wf(y+.5)+')" style="--w:'+w+'ms"><g class="bu">'+thing(p,+c,1,-.5,-.5)+'</g><path class="bs" d="'+[0,1,2,3,4,5,6].map(i=>{const a=i*.8976-1.57,C=Math.cos(a),S=Math.sin(a);return"M"+wf(C*.2)+" "+wf(S*.2-.1)+"l"+wf(C*.14)+" "+wf(S*.14)}).join("")+'" fill="none" stroke="var(--c-ba)" stroke-width=".07" stroke-linecap="round"/></g>'}
  for(const x of p.X.flip||[])s+='<rect x="'+wf(g.ox+x)+'" y="'+g.oy+'" width="1" height="'+n+'" fill="var(--fu-v)" opacity=".17"/>';
  // A room that has all it needs gets a slightly lighter ground
  if(!bare)for(let r=0;r<p.k;r++)if(roomOk(p,r,val))p.room.forEach((q,i)=>{if(q===r){const[x,y]=xy(i);s+='<rect x="'+wf(x)+'" y="'+wf(y)+'" width="1.003" height="1.003" fill="var(--fu-d)"/>'}});
  {let d="";for(let a=1;a<n;a++)d+="M"+wf(g.ox+a)+" "+g.oy+"v"+n+"M"+g.ox+" "+wf(g.oy+a)+"h"+n;s+='<path d="'+d+'" stroke="var(--fu-g)" stroke-width="'+(mini?.05:.028)+'"/>'}
  for(let c=0;c<N;c++){const[x,y]=xy(c),v=val[c];
    if(p.kind[c])s+=(p.kind[c]===1?beam:net)(x,y,mini);
    else if(v===1||v===2){const d=dirOf(p,c,v),t=thing(p,c,v,x,y,mini),F=opt.fly&&opt.fly[c],T=F?flyMs(p,F[0],c):0;
      if(F&&F[1]<T)over+='<g class="fui fl" data-c="'+c+'" style="--dx:'+(F[0]%n-c%n)+"px;--dy:"+((F[0]/n|0)-(c/n|0))+"px;--t:"+T+"ms;--w:"+-Math.round(F[1])+'ms">'+t+"</g>";
      else s+='<g class="fui'+(opt.an?" an":"")+'" data-c="'+c+'"'+(opt.an?' style="--w:'+(.15+k++*.09).toFixed(2)+"s;--dx:"+(d==="r"?-1.2:0)+"px;--dy:"+(d==="u"?1.2:d==="d"?-1.2:0)+'px"':"")+">"+t+"</g>"}
    else if(v===0&&!done&&!mini)s+=X_(x+.5,y+.5);
    if(c%n<n-1&&p.room[c]!==p.room[c+1])wl+="M"+wf(x+1)+" "+wf(y)+"v1";if(c<N-n&&p.room[c]!==p.room[c+n])wl+="M"+wf(x)+" "+wf(y+1)+"h1";
    if(opt.hin&&opt.hin.has(c))over+='<rect class="ahi" x="'+wf(x+.07)+'" y="'+wf(y+.07)+'" width=".86" height=".86" rx=".18" stroke-width=".05"/>';
    if(opt.err&&opt.err.has(c))over+='<rect class="aer" x="'+wf(x+.09)+'" y="'+wf(y+.09)+'" width=".82" height=".82" rx=".18" stroke-width=".06"/>'}
  s+='<path d="'+wl+'" fill="none" stroke="var(--fu-l)" stroke-width="'+(mini?.12:.075)+'" stroke-linecap="round"/><rect x="'+g.ox+'" y="'+g.oy+'" width="'+n+'" height="'+n+'" rx="'+(mini?.18:.12)+'" fill="none" stroke="var(--fu-l)" stroke-width="'+(mini?.12:.085)+'"/>'+over;
  if(!bare){
    // Small balloon and stone above their numbers, wind and turned columns
    const ic=(h,x,y,k=.56)=>'<g transform="translate('+wf(x-k/2)+" "+wf(y-k/2)+") scale("+k+')">'+h+"</g>",L=g.ox,T=g.oy;
    if(wd)s+=ic(balloon(0,0,{dir:"r"}),L+.3,T-1.08)+'<path d="M'+wf(L+.75)+" "+wf(T-1.08)+"h"+wf(n-1.1)+'m-.16-.14l.16 .14l-.16 .14" fill="none" stroke="var(--fu-w)" stroke-width=".05" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/>'+ic(stone(0,0),L+n+.46,T-.36);
    else if(one)s+=ic(balloon(0,0),L-.66,T-.33,.46)+ic(stone(0,0),L-.26,T-.33,.46);
    else s+=ic(balloon(0,0),L-.46,T-.33)+ic(stone(0,0),L+n+.46,T-.33);
    for(const x of p.X.flip||[])s+='<path d="M'+wf(L+x+.5)+" "+wf(T-.5)+'v.3m-.11-.11l.11 .11l.11-.11" fill="none" stroke="var(--fu-v)" stroke-width=".06" stroke-linecap="round" stroke-linejoin="round"/>';
    s+=["l","r","t"].map(q=>'<rect class="es" data-s="'+q+'"/>').join("");
    p.L.forEach((l,i)=>{const[x,y]=edgeOf(p,l),c=cntL(p,l,val),hid=l.hid&&!done,ok=!l.hid&&c===l.s||done,bad=!hid&&!done&&c>l.s;
      s+='<g class="ei" data-i="'+i+'" transform="translate('+wf(x)+" "+wf(y)+')">'+(ok?'<circle r=".36" fill="var(--okt)"/>':"")+TX(0,0,hid?"?":l.s,.48,hid?"var(--fu-h)":bad?"var(--fu-e)":ok?"var(--okn)":l.w===0?"var(--c-ba)":l.w===1?"var(--fu-s)":"var(--fu-t)",'style="font-weight:'+(ok||bad?700:500)+'"')+"</g>"})}
  if(opt.x)s+=opt.x;const m=mini?.1:0,vb=opt.vb||[-m,-m,g.W+2*m,g.H+2*m].map(wf).join(" ");
  return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+vb+'" class="wsv'+(mini?" mini":"")+'"'+(opt.u?' width="'+Math.round(g.W*opt.u)+'" height="'+Math.round(g.H*opt.u)+'"':"")+">"+s+"</svg>"}
// Small boards by hand: letters = rooms, # beam, = net, O balloon, X stone. Also the example of the help
function hand(m,rows,vals,X={}){const g=[...rows.join("")],L=[...new Set(g.filter(c=>c!=="#"&&c!=="="))];return FU.open({mode:m,n:rows.length,g:g.map(c=>L.indexOf(c)),d:g.map(c=>c==="#"?1:c==="="?2:0),X,z:[...vals.join("")].map(c=>c==="O"?1:c==="X"?2:0),h:[]})}
const PICS={classic:["classic",["aaab","#abb","ccb#","cccc"],["X.O.","..O.","..X.","..XO"]],oder:["oder",["aab","a#b","ccb"],["..O","X..","X.."]],doppelt:["doppelt",["abbb","abbb","abba","aaaa"],["O..O","...O",".XXO",".XX."]],
  netz:["netz",["abbc","abcc","ab#c","aaa="],["O.O.","..O.",".X.X",".X.."]],abstand:["classic",["aaa","abb","bbb"],["O..","...",".OX"]],wind:["wind",["aab","abb","aab"],[".OO",".X.",".X."]],welt:["welt",["abb","abb","acc"],["OXO","...","XOX"],{flip:[1]}],zahl:["classic",["abb","a#c","acc"],["OXO","...","XOX"]]};
// Small pictures of the types for the list, the start screen (an: everything floats to its place) and the high scores
function miniSVG(k,an){if(k==="daily")k=dType(dKey());const nr=k==="verdeckt"||k==="summe",p=hand(...PICS[nr?"zahl":k]||PICS.classic),o={mini:1,an};
  if(nr){const T=(x,t,c)=>t.map((q,i)=>TX(x,i+.5,q,.72,q==="?"?"var(--fu-h)":c)).join("");o.x=k==="summe"?T(-.55,[3,0,3],"var(--fu-t)"):T(-.55,[2,"?",1],"var(--c-ba)")+T(3.55,["?",0,2],"var(--fu-s)");o.vb=k==="summe"?"-1.05 -.55 4.2 4.2":"-.95 -.95 4.9 4.9"}
  // Abstand: a small cross between two that touch, this is not allowed
  if(k==="abstand")o.x='<path d="M1.8 2.3l.4 .4m0-.4l-.4 .4" stroke="var(--fu-r)" stroke-width=".34" stroke-linecap="round"/><path d="M1.8 2.3l.4 .4m0-.4l-.4 .4" stroke="var(--fu-e)" stroke-width=".17" stroke-linecap="round"/>';
  return boardSVG(p,p.val,o)}
// ---- Tagesrätsel: one puzzle per day (the same for everyone), the game type changes every day ----
// The order is fixed and separate from GRP, so new types don't change earlier days
const DTYPES=["classic","netz","welt","verdeckt","oder","wind","summe","abstand","doppelt"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dType=k=>DTYPES[Math.round(new Date(k+"T12:00:00").getTime()/864e5)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString(TXT.loc,{day:"numeric",month:"long"});
const dArg=k=>{let h=1779033703;for(const ch of"fu-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;const m=dType(k);return[m,szN(m,"mittel"),"mittel",h>>>0]};
function makeDaily(k){const p=FU.gen(...dArg(k));if(p)p.day=k;return p}
