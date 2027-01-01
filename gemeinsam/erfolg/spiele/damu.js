// Stausee (Jo, 2027-01-01: "1" of five drafts with Nessi): Nessi comes up from the bottom of the lake, looks around, then her child comes up in another lake and sends her a heart.
// S(): the solved board as things that can be drawn anywhere. u = size of a cell in px, X(i) left edge of column i, Y(k) bottom edge of row k from the ground
const S=()=>{const sv=q("svg")[0],M=map(sv),g=P.g0,u=M(1,0)[0]-M(0,0)[0],X=i=>M(g.ox+i,0)[0],Y=k=>M(0,g.oy+P.h-k)[1],n=P.n,css=v=>getComputedStyle(sv).getPropertyValue(v).trim(),L=[];
  for(let i=0;i<n;i++){if(P.V[i]<=P.z[i])continue;let j=i;while(j+1<n&&P.V[j+1]===P.V[i]&&P.V[j+1]>P.z[j+1])j++;L.push({a:i,b:j,v:P.V[i],y:Y(P.V[i]-.2),bot:Y(Math.min(...P.z.slice(i,j+1))),cx:X((i+j+1)/2)});i=j}
  const wet=i=>L.find(l=>i>=l.a&&i<=l.b),top=i=>{const l=wet(i);return l?l.y:Y(P.z[i])},y0=M(0,0)[1]-10,hide=[...q("svg>rect").filter(e=>e.getAttribute("fill")==="var(--c-dv)"),...q("svg>g:not(.dst):not(.ei)>path").filter(e=>e.getAttribute("stroke")==="var(--c-dw)").map(e=>e.parentNode)];
  const B=q("svg>g>path").filter(e=>e.getAttribute("fill")==="var(--c-dt)"&&e===e.parentNode.firstElementChild).map(e=>e.parentNode),bc=(P.boat||[]).map((b,i)=>b==null?-1:i).filter(i=>i>=0),boats=B.map((e,j)=>({e,l:wet(bc[j])}));
  const col=css("--c-dw"),dv=css("--c-dv"),o=+css("--dm-o")||.3;
  // One lake with its surface at lv (px), sf(x): how far it is lifted there
  const water=(l,lv,sf)=>{const c=E.x,R=[];let r=[];c.save();c.globalAlpha=o;c.fillStyle=dv;c.beginPath();for(let i=l.a;i<=l.b;i++){const b=Y(P.z[i]);if(lv>=b-.5){if(r.length>1)R.push(r);r=[];continue}const x0=X(i);c.moveTo(x0,b);for(let k=0;k<=8;k++){const x=x0+u*k/8,y=Math.min(b,lv+sf(x));c.lineTo(x,y);r.push([x,y])}c.lineTo(x0+u+.3,b);c.closePath()}c.fill();c.restore();if(r.length>1)R.push(r);for(const p of R)line(p,u*.075,1,col)};
  const calm=x=>-.055*u*Math.sin((x-X(0))/u*PI2);
  return{u,X,Y,n,L,wet,top,y0,hide,boats,col,water,calm,lt:K.l?"#1c5f9c":"#dff0ff",x0:X(0),x1:X(n),end:Y(0)}};
const put=(X,Y,s,r,f,a=1,fx=1)=>{if(a<=0||s<=0)return;const c=E.x;c.save();c.globalAlpha=cl(a);c.translate(X,Y);if(r)c.rotate(r);c.scale(s*fx,s);c.lineCap=c.lineJoin="round";f(c);c.restore();c.globalAlpha=1};
const splash=(Z,X,Y,dt,p=1,n=8)=>{const t=dt/620;if(t<=0||t>=1)return;for(let i=0;i<n;i++){const a=(i/(n-1)-.5)*1.8,r=.75+.5*((i*37%10)/10);dot(X+Math.sin(a)*Z.u*1.1*p*r*t,Y-Math.cos(a)*Z.u*1.8*p*r*t+Z.u*2.3*p*t*t,Z.u*.065*(1.15-t*.6),(1-t)*1.2,Z.lt)}};
const ripple=(Z,x,X,dt,A=.3)=>{if(dt<=0||dt>1300)return 0;const r=Math.abs(x-X)/Z.u,t=dt/1000;return A*Z.u*Math.exp(-3.2*t)*Math.cos(t*13-r*2.6)*Math.exp(-r*.55)*cl(1-(r-t*5)*2)};
const none={d:0,f(){}};
const NC=()=>({a:K.l?"#6fb07c":"#a5dcae",b:K.l?"#2f7a4a":"#4f9f68",d:K.l?"#1d4a2e":"#1f4a31",y:K.l?"#dff0c8":"#e6f5cf",f:"#e0a63c"});
// A layer of its own: what is drawn there shows fully in the air and pale below the surface, never in front of the stones
let lay=null;const inLake=(Z,f,lv=l=>l.y)=>{const x=E.x,C=x.canvas;if(!lay)lay=document.createElement("canvas");if(lay.width!==C.width||lay.height!==C.height){lay.width=C.width;lay.height=C.height}const c=lay.getContext("2d");c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,C.width,C.height);c.setTransform(x.getTransform());c.lineCap=c.lineJoin="round";f(c);
  const show=(a,p)=>{x.save();x.beginPath();p();x.clip();x.globalAlpha=a;x.setTransform(1,0,0,1,0,0);x.drawImage(lay,0,0);x.restore()};
  show(1,()=>{for(let i=-1;i<=Z.n;i++){const l=i>=0&&i<Z.n?Z.wet(i):null,y=i<0||i===Z.n?Z.end:l?Math.min(lv(l),Z.Y(P.z[i])):Z.Y(P.z[i]);x.rect(Z.X(i)-.2,Z.y0-40,Z.u+.4,y-Z.y0+40)}});
  show(.5,()=>{for(const l of Z.L)for(let i=l.a;i<=l.b;i++){const y=lv(l),b=Z.Y(P.z[i]);if(b>y)x.rect(Z.X(i),y,Z.u+.2,b-y)}})};
// Tapered body along the points p (from thick to thin), r0 to r1, with an outline
const wurm=(c,p,r0,r1,N,belly)=>{const r=i=>mix(r0,r1,i/(p.length-1)),d=(i,q,f,o=0)=>{c.fillStyle=f;c.beginPath();c.arc(p[i][0]+(belly||0)*o,p[i][1],q,0,PI2);c.fill()};for(let i=0;i<p.length;i++)d(i,r(i)+N.w,N.d);for(let i=0;i<p.length;i++)d(i,r(i),N.b);if(belly)for(let i=0;i<p.length;i++)d(i,r(i)*.45,N.y,r(i)*.5)};
// Nessi: x, y = middle of the body at the water line, h = length of the neck in px, s = size, dir 1 looks right. b blink 0 to 1, m mouth 0 to 1, ck full cheeks 0 to 1, lx ly where she looks, sw how the neck sways. Gives back where the head is
const nes=(c,Z,o)=>{const u=Z.u*o.s,N=NC(),dir=o.dir||1,w=Math.min(o.w||9e9,u*1.5)/2;N.w=u*.032;const at=k=>[o.x+dir*u*(-.3*Math.sin(k*Math.PI*.95)+.16*k)+(o.sw||0)*u*k*k,o.y+u*.2-(o.h+u*.2)*k],H=at(1);
  c.lineWidth=u*.045;c.strokeStyle=N.d;
  // body with flippers
  const g=c.createLinearGradient(0,o.y-u*.3,0,o.y+u*.7);g.addColorStop(0,N.a);g.addColorStop(.5,N.b);c.fillStyle=g;c.beginPath();c.ellipse(o.x-dir*u*.05,o.y+u*.3,w*.94,u*.42,0,0,PI2);c.fill();c.stroke();c.save();c.fillStyle=N.a;for(const[a,b,q]of[[-.45,.18,.07],[-.2,.3,.05],[.4,.22,.06]]){c.beginPath();c.arc(o.x+a*w,o.y+u*b,u*q,0,PI2);c.fill()}c.restore();for(const e of[-1,1]){const f=Math.sin((o.t||0)/150+e)*.25;c.save();c.translate(o.x+e*w*.5,o.y+u*.55);c.rotate(-e*(.5+f));c.beginPath();c.ellipse(0,u*.18,u*.1,u*.25,0,0,PI2);c.fill();c.stroke();c.restore()}
  // fins along the back of the neck
  c.fillStyle=N.f;for(let i=1;i<6;i++){const a=at(i/6.6),q=u*(.2-.012*i);c.beginPath();c.moveTo(a[0]-dir*q*.6,a[1]-u*.1);c.lineTo(a[0]-dir*(q+u*.13),a[1]-u*.03);c.lineTo(a[0]-dir*q*.6,a[1]+u*.1);c.closePath();c.fill();c.stroke()}
  const p=[];for(let i=0;i<=30;i++)p.push(at(i/30));wurm(c,p,u*.24,u*.155,N,dir);
  c.save();c.translate(H[0],H[1]);c.scale(u*dir,u);c.rotate((o.r||0));c.lineWidth=.04;const ck=o.ck||0;
  c.fillStyle=N.f;for(const[e,h,q]of[[-.3,.2,-.16],[-.14,.25,-.07],[.03,.17,0]]){c.beginPath();c.moveTo(e-.05,-.06);c.quadraticCurveTo(e-.08+q,-.2,e-.05+q,-.24-h*.6);c.quadraticCurveTo(e+.12+q*.4,-.26,e+.16,-.12);c.closePath();c.fill();c.stroke()}
  const G=c.createLinearGradient(0,-.3,0,.28);G.addColorStop(0,N.a);G.addColorStop(1,N.b);c.fillStyle=G;c.beginPath();c.moveTo(-.3,0);c.bezierCurveTo(-.32,-.3,.1,-.34,.2,-.16);c.bezierCurveTo(.36,-.19,.56,-.12,.56,.03);c.bezierCurveTo(.56,.2+ck*.08,.3,.24+ck*.1,.1,.23+ck*.08);c.bezierCurveTo(-.15,.24,-.3,.18,-.3,0);c.closePath();c.fill();c.stroke();
  if(ck>0){c.fillStyle=N.a;c.beginPath();c.arc(.2,.1,.19*ck,0,PI2);c.fill();c.stroke()}
  const m=o.m||0;if(m>.05){c.fillStyle="#7a2f2a";c.beginPath();c.ellipse(.38,.1,.13,.11*m,-.1,0,PI2);c.fill();c.stroke();if(m>.5){c.fillStyle="#e88b7d";c.beginPath();c.ellipse(.37,.15,.07,.035,0,0,PI2);c.fill()}}else if(!ck){c.beginPath();c.moveTo(.5,.08);c.quadraticCurveTo(.36,.18,.17,.1);c.stroke()}
  c.fillStyle=N.d;for(const e of[.43,.5]){c.beginPath();c.arc(e,-.055,.018,0,PI2);c.fill()}c.fillStyle="rgba(224,112,95,.55)";c.beginPath();c.arc(.06,.09,.06,0,PI2);c.fill();
  const b=1-(o.b||0);for(const[e,q]of[[-.1,1],[.1,.9]]){c.fillStyle="#fff";c.beginPath();c.ellipse(e,-.11,.085*q,.11*q*Math.max(.12,b),0,0,PI2);c.fill();c.lineWidth=.028;c.stroke();if(b>.35){c.fillStyle="#1b1c1e";c.beginPath();c.arc(e+.028*(o.lx??.7),-.11+.045*(o.ly||0),.048*q,0,PI2);c.fill();c.fillStyle="#fff";c.beginPath();c.arc(e+.028*(o.lx??.7)+.016,-.13+.045*(o.ly||0),.016,0,PI2);c.fill()}}
  c.restore();return H};
const herz=(Z,x,y,s,a)=>put(x,Math.max(y,Z.y0+4),Z.u*s,0,c=>{c.fillStyle="#e0705f";c.beginPath();c.moveTo(0,.3);c.bezierCurveTo(-.55,-.08,-.25,-.45,0,-.16);c.bezierCurveTo(.25,-.45,.55,-.08,0,.3);c.fill()},a);
const wink=(t,a,b=230)=>t>a&&t<a+b?Math.sin((t-a)/b*Math.PI)**.5:0;
// The lakes drawn by us, so that the surface can move. sf(l, x), lv(l): height of the surface
const seen=(Z,sf,lv=l=>l.y)=>{Z.hide.forEach(e=>op(e,0));Z.L.forEach(l=>Z.water(l,lv(l),x=>Z.calm(x)+(sf?sf(l,x):0)))};
// The line of the surface again, in front of her
const vorn=(Z,l,sf,lv=l.y)=>{const r=[];for(let i=l.a;i<=l.b;i++)if(lv<Z.Y(P.z[i])-.5)for(let k=0;k<=8;k++){const x=Z.X(i)+Z.u*k/8;r.push([x,lv+Z.calm(x)+(sf?sf(l,x):0)])}line(r,Z.u*.075,.9,Z.col,Z.u*.5)};
// Where she fits best: wide, with air above. s size, h length of the neck, dir towards the lower side
const platz=(Z,l)=>{const w=l.b-l.a+1,air=(l.y-Z.y0)/Z.u,s=Math.min(.95+.24*w,1.75,air/1.05),h=Math.min(s*1.15,air-.56*s)*Z.u,L=l.a?P.z[l.a-1]:0,R=l.b<Z.n-1?P.z[l.b+1]:0;return{l,w,s,h,wd:w*Z.u*.94,dir:L<R?-1:L>R?1:l.cx>(Z.x0+Z.x1)/2?-1:1}};
const beste=Z=>Z.L.map(l=>platz(Z,l)).sort((a,b)=>(b.s*2+b.h/Z.u)-(a.s*2+a.h/Z.u))[0];
// Bubbles from the ground of a lake, from ms a to b
const blasen=(Z,l,t,a,b)=>{const H=l.bot-l.y;for(let i=0;i<9;i++){const s=a+(b-a)*i/9,k=(t-s)/(260+H/Z.u*75);if(k<=0||k>=1)continue;const x=l.cx+Math.sin(i*2.4+k*5)*Z.u*.24,y=l.bot-H*k;if(y<Z.Y(P.z[Math.max(l.a,Math.min(l.b,Math.floor((x-Z.x0)/Z.u)))]))ring(x,y,Z.u*(.05+.025*(i%3)),Z.u*.03,.9*(1-k*.3),Z.lt)}};
// Body below the ground at k = 0, at the surface at k = 1
const hoch=(Z,p,k)=>mix(p.l.bot+p.h+Z.u*.6*p.s,p.l.y+Z.u*.12,k);

// she comes up from the deep, looks around, then her child comes up too and gets a heart
const make=()=>{const Z=S(),u=Z.u;if(!Z.L.length)return none;const p=beste(Z),o=Z.L.filter(l=>l!==p.l).map(l=>platz(Z,l)).sort((a,b)=>Math.abs(a.l.cx-p.l.cx)-Math.abs(b.l.cx-p.l.cx))[0],q=o?{...o,s:Math.min(.85,o.s),h:Math.min(u*.72,o.h),x:o.l.cx,wd:u*.9}:p.w>1?{...p,s:.72,h:u*.5,x:p.l.cx+p.dir*p.w*u*.33,wd:u*.7}:null,X=p.l.cx-(!o&&q?p.dir*u*.2*p.w:0);if(q)q.dir=q.x<X?1:-1;
  const A=650,B=A+620+(p.l.bot-p.l.y)/u*60,C=B+900,D=C+1500,W0=D+500,sf=t=>(l,x)=>(l===p.l?ripple(Z,x,X,t-B+330,.4)+ripple(Z,x,X,t-D-120,.3)+(t>A-300&&t<B?Math.sin(x/u*6+t/35)*u*.035:0):0)+(q&&l===q.l?ripple(Z,x,q.x,t-C,.3)+ripple(Z,x,q.x,t-D,.25):0);
  return{d:W0+150,f(t){const f=sf(t);seen(Z,f);blasen(Z,p.l,t,0,A+250);if(q)blasen(Z,q.l,t,C-650,C-150);const k=out((t-A)/(B-A))-io((t-D)/480),j=q?back((t-C+120)/420)*(1-io((t-D+80)/420)):0;let H=null,I=null;
    inLake(Z,c=>{if(t<A)return;const e=t-B,turn=e>260&&e<560?-p.dir:e>C-B+150&&q?(q.x<X?-1:1):p.dir;H=nes(c,Z,{x:X,y:hoch(Z,p,k),h:p.h,s:p.s,w:p.wd,dir:turn,t,sw:Math.sin(t/330)*.06,b:wink(e,620)+wink(t,C+620),ly:q&&t>C+100?.6:0,r:q&&t>C+100?.12:0});if(q&&j>0)I=nes(c,Z,{x:q.x,y:hoch(Z,q,0)+(hoch(Z,q,1)-hoch(Z,q,0))*j-u*.14*bump(((t-C-450)/300)%1)*(t>C+450&&t<C+1050?1:0),h:q.h,s:q.s,w:q.wd,dir:q.dir,t:t*1.4,ly:-.5,r:-.12,m:bump((t-C-420)/700),sw:Math.sin(t/200)*.05})});
    for(const l of Z.L)if(l===p.l||q&&l===q.l)vorn(Z,l,f);splash(Z,X,p.l.y,t-B+330,1.1*p.s,10);splash(Z,X,p.l.y,t-D-150,.7);if(q){splash(Z,q.x,q.l.y,t-C+60,.7);if(I)for(let i=0;i<2;i++){const h=(t-C-560-i*260)/820;if(h>0&&h<1)herz(Z,I[0]+Math.sin(h*7+i*2)*u*.12,I[1]-u*(.45+.8*h),.36,1-h*h)}}
    if(t>B&&t<B+700)for(let i=0;i<5;i++)star(H[0]+(i-2)*u*.45,Math.max(Z.y0,H[1]-u*(.3+.35*out((t-B)/700)*(1.4-Math.abs(i-2)*.3))),u*.26*bump((t-B)/700),1,K.h)}}};
