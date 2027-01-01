// ---- Game types and drawing of the board ----
// n: name, d: short line in the list, r: rule at the top of the help
const MD={
  classic:{n:$t("Klassisch"),d:$t("Gleiche Pole berühren sich nie"),r:""},
  daily:{n:$t("Tagesrätsel"),d:$t("Jeden Tag ein neues Rätsel"),r:$t("Jeden Tag ein neues Rätsel in Größe Mittel, die Spielvariante wechselt täglich. Es zählt die erste Lösung des Tages, und jeder Tag in Folge verlängert deine Serie.")},
  verdeckt:{n:$t("Verdeckte Zahlen"),d:$t("Einige Zahlen am Rand fehlen"),r:$t("Ein Fragezeichen verrät seine Zahl nicht. Die übrigen Zahlen reichen für genau eine Lösung.")},
  ladung:{n:$t("Ladung"),d:$t("Nur der Unterschied von Plus und Minus"),r:$t("Jede Zeile und Spalte hat nur eine Zahl: die Pluspole minus die Minuspole. Bei +2 sind es zwei Pluspole mehr, bei 0 gleich viele. Einige Plättchen sind von Anfang an entschieden.")},
  lang:{n:$t("Lange Magnete"),d:$t("Manche Magnete sind drei Felder lang"),r:$t("Lange Plättchen gehen über drei Felder. Ihre Pole sitzen an den Enden, das Feld in der Mitte hat keinen Pol und zählt nicht mit.")},
  eisen:{n:$t("Eisen"),d:$t("An jeder Mutter haftet genau ein Pol"),r:$t("Jede Schraubenmutter wird von genau einem Pol berührt, oben, unten, links oder rechts. Plus oder Minus ist egal.")},
  schraeg:{n:$t("Auch schräg"),d:$t("Gleiche Pole berühren sich auch schräg nie"),r:$t("Gleiche Pole dürfen sich auch über Eck nicht berühren.")},
  kette:{n:$t("Kette"),d:$t("Alle Magnete hängen zusammen"),r:$t("Alle Magnete bilden eine zusammenhängende Gruppe. Jeder berührt mit einer Seite mindestens einen anderen, und keiner liegt abseits.")},
  randlos:{n:$t("Randlos"),d:$t("Am Rand geht es gegenüber weiter"),r:$t("Das Spielfeld hat keinen Rand: Was links hinausgeht, kommt rechts wieder herein, oben und unten ebenso. Auch dort dürfen sich gleiche Pole nicht berühren.")},
  waben:{n:$t("Waben"),d:$t("Jedes Feld hat sechs Nachbarn"),r:$t("Jedes Feld berührt bis zu sechs andere. Die Spalten laufen im Zickzack von oben nach unten, zarte Streifen zeigen sie.")}};
// Order in the list and in the high scores: similar types together, from classic to exotic. [heading, types]
const GRP=[[$t("Original"),["classic","daily"]],[$t("Andere Zahlen"),["verdeckt","ladung"]],[$t("Andere Teile"),["lang","eisen"]],[$t("Neue Regeln"),["schraeg","kette"]],[$t("Ganz anders"),["randlos","waben"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m==="daily"?"daily":m&&m!=="classic"?m+"-"+z:z;
const SZ={klein:{n:$t("Klein"),w:6},mittel:{n:$t("Mittel##Größe"),w:8},gross:{n:$t("Groß"),w:10},mega:{n:$t("Mega"),w:12}},SZK=["klein","mittel","gross","mega"];
const szN=(m,z)=>SZ[z].w,szTx=(m,z)=>SZ[z].w+"×"+SZ[z].w,dimTx=p=>p.n+"×"+p.n;
// ---- State ----
// One value per cell: null open, 0 empty, 1 plus, 2 minus, 3 a magnet whose direction is still open (Jo, 2027-01-01), then at both ends. Nuts and the middle of a long magnet are always null. p.val is the solution in the same form, there with 0
const st0=p=>{const s=Array(p.N).fill(null);p.fix.forEach(c=>s[c]=p.val[c]);return s};
// The other end gets the other pole. v null: the tile is open again
function put(p,s,c,v){s[c]=v;s[p.pt[c]]=v===1?2:v===2?1:v}
// The end that stands for a cell in the middle of a long magnet
const endOf=(p,c)=>p.pt[c]!==-2?c:p.pt[c-1]===c+1?c-1:c-p.n;
// The numbers at the edge. A magnet whose direction is open counts once where both its ends lie in the line.
// i: number, l: line, b: 1 plus, 2 minus, 0 the difference (Ladung), s: side, g: shown, ok: reached, ov: too many, h: hidden
function nums(p,val){const R=[],C=(l,b)=>l.c.reduce((a,c)=>a+(val[c]===b||val[c]===3&&c<p.pt[c]&&l.c.includes(p.pt[c])?1:0),0);p.L.forEach((l,i)=>{const r=l.k==="r";
  if(p.m==="ladung"){const d=C(l,1)-C(l,2),all=l.c.every(c=>p.pt[c]<0||val[c]!=null&&(val[c]!==3||l.c.includes(p.pt[c])));R.push({i:2*i,l,b:0,s:r?"l":"t",g:(l.d>0?"+":l.d<0?"−":"")+Math.abs(l.d),ok:all&&d===l.d,ov:all&&d!==l.d})}
  else for(const b of[1,2]){const h=b===1?l.hp:l.hm,g=b===1?l.p:l.m,k=C(l,b);R.push({i:2*i+b-1,l,b,s:b===1?r?"l":"t":r?"r":"b",g,h:!!h,ok:!h&&k===g,ov:!h&&k>g})}});return R}
// Equal poles that touch
const clash=(p,val)=>{const S=new Set();for(let c=0;c<p.N;c++)if(val[c]===1||val[c]===2)for(const q of p.ad[c])if(val[q]===val[c]&&q!==c)S.add(c);return S};
// ---- Drawing ----
// Everything in units of a cell. Margins: ox left, rx right, oy above, by below. bw, bh: the board without them
const wf=x=>(+x).toFixed(3),TX=(x,y,t,s,c,e)=>'<text x="'+wf(x)+'" y="'+wf(y+s*.355)+'" font-size="'+wf(s)+'" fill="'+c+'" '+(e||"")+">"+t+"</text>";
function geo(p,bare){const one=p.m==="ladung",hx=p.m==="waben",ox=bare?0:.86,oy=bare?0:.82,rx=bare?0:one?.1:.86,by=bare?0:one?.1:.82,bw=p.n+(hx?.5:0),bh=hx?(p.n-1)*.866+1:p.n;return{ox,oy,rx,by,bw,bh,W:bw+ox+rx,H:bh+oy+by}}
const dimOf=p=>{const g=p.g0||(p.g0=geo(p));return[g.W,g.H]};
// Middle of a cell
const mid=(p,c,g)=>{g=g||p.g0||(p.g0=geo(p));const x=c%p.n,y=c/p.n|0;return p.m==="waben"?[g.ox+x+.5+(y%2?.5:0),g.oy+y*.866+.5]:[g.ox+x+.5,g.oy+y+.5]};
const cellXY=(p,c,g)=>{const[x,y]=mid(p,c,g);return[x-.5,y-.5]};
function cellAt(p,x,y){const g=p.g0||(p.g0=geo(p));if(p.m!=="waben"){const X=Math.floor(x-g.ox),Y=Math.floor(y-g.oy);return X>=0&&Y>=0&&X<p.n&&Y<p.n?Y*p.n+X:-1}
  let b=-1,d=.36;for(let c=0;c<p.N;c++){const[a,e]=mid(p,c,g),q=(a-x)**2+(e-y)**2;if(q<d){d=q;b=c}}return b}
// Where a number stands
function edgeOf(p,o){const g=p.g0||(p.g0=geo(p)),c=o.l.c,[x0,y0]=mid(p,c[0],g),[x1]=mid(p,c[p.n-1],g);return o.s==="l"?[g.ox-.44,y0]:o.s==="r"?[g.ox+g.bw+.44,y0]:o.s==="t"?[x0,g.oy-.42]:[x1,g.oy+g.bh+.42]}
// The tiles: c and q = both ends, c plus-side first in reading order, a b middle of c, dx dy way to q, d its length
function tilesOf(p){if(p.T)return p.T;const g={ox:0,oy:0},T=[];for(let c=0;c<p.N;c++){const q=p.pt[c];if(q<c)continue;const[a,b]=mid(p,c,g),[x,y]=mid(p,q,g);let dx=x-a,dy=y-b;if(p.m==="randlos"){if(Math.abs(dx)>2)dx=-1;if(Math.abs(dy)>2)dy=-1}T.push({c,q,a,b,dx,dy,d:Math.round(Math.hypot(dx,dy)*1000)/1000,two:Math.abs(x-a-dx)>.1||Math.abs(y-b-dy)>.1,x2:x-dx,y2:y-dy})}return p.T=T}
const sign=(x,y,v,c,k=1,w=.085)=>'<path d="M'+wf(x-.15*k)+" "+wf(y)+"h"+wf(.3*k)+(v===1?"M"+wf(x)+" "+wf(y-.15*k)+"v"+wf(.3*k):"")+'" stroke="'+c+'" stroke-width="'+wf(w*k)+'" stroke-linecap="round" fill="none"/>';
// Gradients run only across the magnet, from the side nearer to above left. So both halves are equally light where they meet and look like one piece of metal (Jo, 2027-01-01)
const GC={p:"p",m:"m",i:"i"},ang=(dx,dy)=>Math.round(Math.atan2(dy,dx)*180/Math.PI);
let uidN=0;
function defs(id,A){let s="";for(const a of A){const r=a*Math.PI/180,x=0,y=.42*(Math.cos(r)*.9-Math.sin(r)*.44>0?-1:1);for(const k in GC)s+='<linearGradient id="'+id+k+a+'" gradientUnits="userSpaceOnUse" x1="'+wf(x)+'" y1="'+wf(y)+'" x2="'+wf(-x)+'" y2="'+wf(-y)+'"><stop offset="0" stop-color="var(--c-'+k+'a)"/><stop offset=".42" stop-color="var(--c-'+k+'b)"/><stop offset="1" stop-color="var(--c-'+k+'c)"/></linearGradient>'}return s}
// A magnet in its own direction: plus at 0 0, minus at d 0. a: this direction in degrees
function mag(id,a,d,o={}){const t=o.t||.39,r=o.r||.17,e=.41,L=d+2*e,c=d>1.5?.5:d/2,G=k=>'fill="url(#'+id+k+a+')"';
  const half=(f,x0,x1,l,q)=>'<path d="M'+wf(x0+(l?r:0))+" "+-t+"H"+wf(x1-(q?r:0))+(q?"a"+r+" "+r+" 0 0 1 "+r+" "+r+"V"+wf(t-r)+"a"+r+" "+r+" 0 0 1 "+-r+" "+r:"V"+t)+"H"+wf(x0+(l?r:0))+(l?"a"+r+" "+r+" 0 0 1 "+-r+" "+-r+"V"+wf(r-t)+"a"+r+" "+r+" 0 0 1 "+r+" "+-r:"V"+-t)+'Z" '+f+"/>";
  const box=(x,ex)=>'<rect x="'+wf(x-e)+'" y="'+wf(x-t)+'" width="'+wf(L-2*x)+'" height="'+wf(2*t-2*x)+'" rx="'+wf(Math.max(.05,r-x))+'" '+ex+"/>";
  // Shadow: three soft layers instead of a blur, which is slow with many magnets
  const sh=o.mini?"":'<g transform="rotate('+-a+')"><g transform="translate(.02 .055) rotate('+a+')">'+box(-.045,'fill="var(--mg-sh)" opacity=".28"')+box(-.02,'fill="var(--mg-sh)" opacity=".4"')+box(.01,'fill="var(--mg-sh)" opacity=".5"')+"</g></g>";
  return sh+half(G("p"),-e,c,1,0)+(d>1.5?'<g transform="translate(1 0)">'+half(G("i"),-.5,.5,0,0)+"</g>":"")+'<g transform="translate('+wf(d)+' 0)">'+half(G("m"),c-d+(d>1.5?1:0),e,0,1)+"</g>"+(o.mini?"":box(.045,'fill="none" stroke="#fff" stroke-width=".022" opacity=".3"'))+box(0,'class="mrm"')}
// A magnet whose direction is still open: plain steel, plus and minus at both ends
const magU=(id,a,d,hx)=>'<rect x="-.38" y="-.36" width="'+wf(d+.76)+'" height=".72" rx="'+(hx?.34:.17)+'" fill="url(#'+id+"i"+a+')" stroke="var(--c-ia)" stroke-width=".045"/>',
  pmS=(x,y)=>'<path d="M'+wf(x-.12)+" "+wf(y-.06)+"h.24M"+wf(x)+" "+wf(y-.18)+"v.24M"+wf(x-.12)+" "+wf(y+.17)+'h.24" stroke="var(--c-us)" stroke-width=".07" stroke-linecap="round" fill="none"/>';
function nut(id,x,y,k){let d="";for(let i=0;i<6;i++)d+=(i?"L":"M")+wf(.36*Math.cos(i*Math.PI/3))+" "+wf(.36*Math.sin(i*Math.PI/3));return'<g transform="translate('+wf(x)+" "+wf(y)+')"><path d="'+d+'Z" fill="url(#'+id+'i0)" stroke="'+(k===1?"var(--okn)":k>1?"var(--mg-e)":"var(--c-ic)")+'" stroke-width="'+(k?.075:.05)+'" stroke-linejoin="round"/><circle r=".16" fill="var(--mg-k)" stroke="var(--c-ic)" stroke-width=".05"/></g>'}
// ---- Iron filings ----
// They lie on every tile marked as empty and turn along the field of all magnets on the board. Their places are fixed, so the same filing turns when a magnet is set
function filPts(p){if(p.fp)return p.fp;const R=MG.rng(5),g=p.n>8?.195:.155,r=p.m==="waben"?.33:.35,o={ox:0,oy:0};p.fp=[];for(let c=0;c<p.N;c++){const q=[],[cx,cy]=mid(p,c,o),k=Math.round(2*r/g);if(p.pt[c]>=0)for(let j=0;j<=k;j++)for(let i=0;i<=k;i++){const x=(i/k-.5)*2*r,y=(j/k-.5)*2*r,a=R(),b=R(),z=R();if(p.m!=="waben"||Math.hypot(x,y)<.36)q.push([cx+x+(a-.5)*.07,cy+y+(b-.5)*.07,z*Math.PI])}p.fp.push(q)}return p.fp}
// x, y, angle a and strength k (0 to 2) of every filing. Randlos: the field goes over the edge as well
function field(p,val){const F=[],Q=[],o={ox:0,oy:0},P=filPts(p),W=p.m==="randlos"?p.n:0;for(let c=0;c<p.N;c++)if(val[c]===1||val[c]===2)Q.push([...mid(p,c,o),val[c]===1?1:-1]);
  for(let c=0;c<p.N;c++)if(val[c]===0&&p.pt[c]>=0)P[c].forEach(([x,y,z],i)=>{let ex=0,ey=0;for(const[a,b,k]of Q){let u=x-a,w=y-b;if(W){u-=W*Math.round(u/W);w-=W*Math.round(w/W)}const r=Math.max(.05,u*u+w*w),f=k/(r*Math.sqrt(r));ex+=f*u;ey+=f*w}const m=Math.hypot(ex,ey);F.push({id:c*99+i,x,y,a:m<.03?z:Math.atan2(ey,ex),k:m>1?2:m>.3?1:0})});return F}
const filD=F=>{const K=["","",""];for(const f of F){const l=[.055,.068,.078][f.k],u=Math.cos(f.a)*l,w=Math.sin(f.a)*l;K[f.k]+="M"+wf(f.x-u)+" "+wf(f.y-w)+"l"+wf(2*u)+" "+wf(2*w)}return K};
const filG=(F,x,y)=>'<g class="fil" transform="translate('+x+" "+y+')">'+filD(F).map((d,i)=>'<path d="'+d+'" stroke-width="'+[.024,.03,.036][i]+'" opacity="'+[.5,.68,.9][i]+'"/>').join("")+"</g>";
// val: what every cell shows. opt: mini, bare = without numbers, won, u = px per cell, err / hin: sets of cells (wrong, just set by a hint), an: magnets snap in at the start, sn: {cell: ms since this magnet was set}, F: filings to show instead of the finished ones, x: more to draw, vb: view box
function boardSVG(p,val,opt={}){const mini=opt.mini,bare=mini||opt.bare,g=bare?geo(p,1):p.g0||(p.g0=geo(p)),n=p.n,hx=p.m==="waben",done=opt.won,id="mg"+(++uidN)+"-",t=hx?.37:.4,T=tilesOf(p),A=new Set([0]),at=c=>mid(p,c,g);let s="",B="",over="",k=0;
  T.forEach(z=>{A.add(ang(z.dx,z.dy));A.add(ang(-z.dx,-z.dy))});
  const wrap=p.m==="randlos",both=(z,f)=>f(g.ox+z.a,g.oy+z.b)+(z.two?f(g.ox+z.x2,g.oy+z.y2):""),frame=e=>'<rect x="'+wf(g.ox-.04)+'" y="'+wf(g.oy-.04)+'" width="'+wf(g.bw+.08)+'" height="'+wf(g.bh+.08)+'" rx=".2" '+e+"/>";
  s+="<defs>"+defs(id,A)+(wrap?'<clipPath id="'+id+'c">'+frame("")+"</clipPath>":"")+"</defs>";
  if(hx)for(let x=1;x<n;x+=2)s+='<path d="M'+[...Array(n).keys()].map(y=>at(y*n+x).map(wf).join(" ")).join("L")+'" fill="none" stroke="var(--mg-t)" stroke-width=".96" opacity=".05" stroke-linejoin="round" stroke-linecap="round"/>';
  // The empty places of the magnets
  for(const z of T){const a=ang(z.dx,z.dy),em=val[z.c]===0;B+=both(z,(x,y)=>'<g transform="translate('+wf(x)+" "+wf(y)+") rotate("+a+')"><rect x="-.43" y="'+wf(-t-.02)+'" width="'+wf(z.d+.86)+'" height="'+wf(2*t+.04)+'" rx="'+(hx?.38:.22)+'" class="slt'+(em?" em":"")+'" stroke-width="'+(mini?.06:.032)+'"/>'+(z.d>1.5?'<rect x=".62" y="'+wf(-t+.12)+'" width=".76" height="'+wf(2*t-.24)+'" rx=".12" stroke="var(--c-ic)" stroke-width=".03" fill="url(#'+id+"i"+a+')" opacity="'+(em?.3:.5)+'"/>':mini||em?"":'<path d="M'+wf(z.d/2)+" "+wf(-t+.1)+"v.1M"+wf(z.d/2)+" "+wf(t-.1)+'v-.1" stroke="var(--mg-sr)" stroke-width=".032" stroke-linecap="round"/>')+"</g>")}
  if(!mini)B+=filG(opt.F||field(p,val),g.ox,g.oy);
  for(const z of T){const w=val[z.c];if(!w)continue;const a=ang(z.dx,z.dy),b=ang(-z.dx,-z.dy),S=opt.sn&&opt.sn[z.c],C=k=>k===1?"var(--c-ps)":"var(--c-ms)",q=mini?1.25:1,cls=S!=null?' class="snp" style="--w:'+-Math.round(S)+'ms"':opt.an?' class="snp" style="--w:'+Math.round(150+k++*130)+'ms"':"";
    if(w===3){B+=both(z,(x,y)=>'<g class="mgu"><g'+cls+'><g transform="translate('+wf(x)+" "+wf(y)+") rotate("+a+')">'+magU(id,a,z.d,hx)+"</g>"+[0,1].map(i=>pmS(x+i*z.dx,y+i*z.dy)).join("")+"</g></g>");continue}
    B+=both(z,(x,y)=>'<g class="mgt" data-c="'+z.c+'"><g'+cls+'><g transform="translate('+wf(w===1?x:x+z.dx)+" "+wf(w===1?y:y+z.dy)+") rotate("+(w===1?a:b)+')">'+mag(id,w===1?a:b,z.d,{t:hx?.37:.39,r:hx?.34:0,mini})+"</g>"+sign(x,y,w,C(w),q)+sign(x+z.dx,y+z.dy,3-w,C(3-w),q)+(p.fix.has(z.c)&&!mini?'<circle cx="'+wf(x+z.dx/2)+'" cy="'+wf(y+z.dy/2)+'" r=".075" fill="#1b1c1e" stroke="#fff" stroke-opacity=".5" stroke-width=".025"/>':"")+"</g></g>")}
  for(const c of p.fe){const[x,y]=at(c);B+=nut(id,x,y,mini?0:p.nb[c].filter(q=>val[q]>0).length)}
  const rg=(c,cl,w)=>{const[x,y]=at(c);return hx?'<circle class="'+cl+'" cx="'+wf(x)+'" cy="'+wf(y)+'" r=".4" stroke-width="'+w+'"/>':'<rect class="'+cl+'" x="'+wf(x-.41)+'" y="'+wf(y-.41)+'" width=".82" height=".82" rx=".18" stroke-width="'+w+'"/>'};
  if(!mini&&!done)for(const c of clash(p,val)){const[x,y]=at(c);over+='<circle class="aer" cx="'+wf(x)+'" cy="'+wf(y)+'" r=".3" stroke-width=".06"/>'}
  for(const c of opt.hin||[])over+=rg(c,"ahi",.05);for(const c of opt.err||[])over+=rg(c,"aer",.07);
  s+=wrap?'<g clip-path="url(#'+id+'c)">'+B+"</g>"+frame('fill="none" stroke="var(--mg-w)" stroke-width="'+(mini?.09:.05)+'" stroke-dasharray=".16 .14" opacity=".85"'):B;s+=over;
  if(!bare){s+=["l","r","t","b"].map(q=>'<rect class="es" data-s="'+q+'"/>').join("");
    if(p.m!=="ladung")s+='<g class="sg">'+sign(g.ox-.44,g.oy-.42,1,"var(--c-p)",1,.1)+sign(g.ox+g.bw+.44,g.oy+g.bh+.42,2,"var(--c-m)",1,.1)+"</g>";
    for(const o of nums(p,val)){const[x,y]=edgeOf(p,o),ok=o.ok||done,bad=o.ov&&!done,hid=o.h&&!done,v=o.b||(o.l.d>0?1:o.l.d<0?2:0);
      s+='<g class="ei" data-i="'+o.i+'" transform="translate('+wf(x)+" "+wf(y)+')">'+(ok?'<circle r=".36" fill="var(--okt)"/>':"")+TX(0,0,hid?"?":o.g,o.b?.47:.43,hid?"var(--mg-h)":bad?"var(--mg-e)":ok?"var(--okn)":v===1?"var(--c-p)":v===2?"var(--c-m)":"var(--mg-t)",'style="font-weight:'+(ok||bad?700:500)+'"')+"</g>"}}
  if(opt.x)s+=opt.x;const m=mini?.1:0,vb=opt.vb||[-m,-m,g.W+2*m,g.H+2*m].map(wf).join(" ");
  return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+vb+'" class="wsv'+(mini?" mini":"")+'"'+(opt.u?' width="'+Math.round(g.W*opt.u)+'" height="'+Math.round(g.H*opt.u)+'"':"")+">"+s+"</svg>"}
// Small boards by hand: same letters = one tile, three of them a long magnet, # a nut; then + - and . for empty. Also the example of the help
function hand(m,rows,vals,pt){const n=rows.length,g=[...rows.join("")];pt=pt||g.map((c,i)=>{if(c==="#")return-1;const a=[];g.forEach((d,j)=>d===c&&a.push(j));return a.length===3?i===a[1]?-2:a[0]===i?a[2]:a[0]:a.find(j=>j!==i)});return MG.open({mode:m,n,g:pt,X:{},z:[...vals.join("")].map(c=>c==="+"?1:c==="-"?2:0),h:[]})}
const PT4=["aabc","debc","deff","gghh"],PICS={classic:["classic",PT4,["+-+.",".+-.",".-+-","-+.."]],lang:["lang",["aaab","cdeb","cdef","gggf"],["+.-+","-+.-","+-..","-.+."]],eisen:["eisen",["abb","a#c","ddc"],["+..","-..","..."]],schraeg:["schraeg",["aabb","ccdd","eeff","gghh"],["+-..","..+-","....","...."]],kette:["kette",PT4,["+-+.","..-.","..+-","..-+"]],
  randlos:["randlos",PT4,["-+-+","....","-...","+.+-"],[3,2,1,0,7,6,5,4,12,13,11,10,8,9,15,14]],waben:["waben",PT4,["+-.+",".+.-",".-..","..+-"],[1,0,6,7,8,9,2,3,4,5,11,10,13,12,15,14]]};
// Small pictures of the types for the list, the start screen (an: the magnets snap in) and the high scores
function miniSVG(k,an){if(k==="daily")k=dType(dKey());const p=hand(...PICS[k]||PICS.classic),o={mini:1,an};
  if(k==="verdeckt"||k==="ladung"){const T=(l,i,h)=>{const t=h?"?":k==="ladung"?(l.d>0?"+":l.d<0?"−":"")+Math.abs(l.d):l.p,c=h?"var(--mg-h)":k==="ladung"&&l.d<=0?l.d?"var(--c-m)":"var(--mg-t)":"var(--c-p)";return l.k==="r"?TX(-.6,i+.5,t,.72,c):TX(i+.5,-.55,t,.72,c)};
    o.x=p.L.map((l,i)=>T(l,i%4,k==="verdeckt"&&[1,3,4,6].includes(i))).join("");o.vb="-1.15 -1.15 5.3 5.3"}
  if(k==="waben")o.vb="-.1 -.55 4.7 4.7";
  return boardSVG(p,p.val,o)}
// ---- Tagesrätsel: one puzzle per day (the same for everyone), the game type changes every day ----
// The order is fixed and separate from GRP, so new types don't change earlier days
const DTYPES=["classic","eisen","waben","verdeckt","lang","schraeg","randlos","ladung","kette"];
const dKey=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const dType=k=>DTYPES[Math.round(new Date(k+"T12:00:00").getTime()/864e5)%DTYPES.length];
const dTxt=k=>new Date(k+"T12:00:00").toLocaleDateString(TXT.loc,{day:"numeric",month:"long"});
const dArg=k=>{let h=1779033703;for(const ch of"mg-daily-"+k)h=Math.imul(h^ch.charCodeAt(0),3432918353),h=h<<13|h>>>19;const m=dType(k);return[m,szN(m,"mittel"),"mittel",h>>>0]};
function makeDaily(k){const p=MG.gen(...dArg(k));if(p)p.day=k;return p}
