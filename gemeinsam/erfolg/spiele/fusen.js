// Auftrieb (Jo, 2026-12-31: "auftrieb 1", Rundflug). S(): the solved board as things that can be drawn anywhere, u = size of a cell in px
const PB=new Path2D("M0-.42C.2-.42 .29-.27 .29-.12C.29 .06 .13 .18 .05 .23H-.05C-.13 .18-.29 .06-.29-.12C-.29-.27-.2-.42 0-.42Z"),PS=new Path2D("M-.35 .38Q-.4 .1-.27-.08L-.08-.25Q.06-.31 .19-.21L.33 .03Q.39 .2 .35 .38Z");
const S=()=>{const sv=q("svg")[0],M=map(sv),[a0,b0]=M(0,0),u=M(1,0)[0]-a0,g=v=>getComputedStyle(sv).getPropertyValue(v).trim(),n=P.n,[x0,y0]=M(P.g0.ox,P.g0.oy);
  const D=cells("#brd .fui").map(o=>{const c=+o.e.dataset.c,v=P.val[c],d=dirOf(P,c,v);return{g:W(o.e),c,v,X:x0+(c%n+.5)*u,Y:y0+((c/n|0)+.5)*u,r:{u:0,d:180,r:90}[v===1?d:d==="u"?"d":"u"]*Math.PI/180}});
  return{u,x0,y0,x1:x0+n*u,y1:y0+n*u,D,B:D.filter(o=>o.v===1),T:D.filter(o=>o.v===2),p:g("--c-ba"),s:g("--fu-s"),sf:g("--fu-sf"),hide(L){L.forEach(o=>op(o.g,0))}}};
const put=(X,Y,s,r,f,a=1)=>{if(a<=0||s<=0)return;const c=E.x;c.save();c.globalAlpha=cl(a);c.translate(X,Y);if(r)c.rotate(r);c.scale(s,s);f(c);c.restore();c.globalAlpha=1};
// Two eyes and a mouth. lx, ly: where they look, -1 to 1; m: mouth from -1 (round, astonished) to 1 (laughing); k: 0 not there, 1 open, blink in between
const face=(c,y,{lx=0,ly=0,m=.6,k=1,w=.115,q:mc="#1b1c1e"}={})=>{if(k<=0)return;for(const e of[-1,1]){c.fillStyle="#fff";c.beginPath();c.ellipse(e*w,y,.082,.095*k,0,0,PI2);c.fill();c.fillStyle="#1b1c1e";c.beginPath();c.ellipse(e*w+lx*.03,y+ly*.035,.044,.05*k,0,0,PI2);c.fill()}
  c.strokeStyle=c.fillStyle=mc;c.lineWidth=.04;c.lineCap="round";c.beginPath();if(m<0){c.ellipse(0,y+.19,.04,.05,0,0,PI2);c.fill()}else if(m>.8){c.moveTo(-.1,y+.14);c.quadraticCurveTo(0,y+.17,.1,y+.14);c.quadraticCurveTo(.08,y+.27,0,y+.27);c.quadraticCurveTo(-.08,y+.27,-.1,y+.14);c.fill()}else{c.arc(0,y+.1,.1,.5,Math.PI-.5);c.stroke()}};
// Balloon and stone, centre X, Y as on the board. o: r turn, sx, sy, a, f face, w how its string swings, n without string
const balloonAt=(Z,X,Y,o={})=>put(X,Y,Z.u*(o.s||1),o.r||0,c=>{const w=o.w||0;c.scale(o.sx||1,o.sy||1);if(!o.n){c.strokeStyle=Z.p;c.lineWidth=.05;c.lineCap="round";c.beginPath();c.moveTo(0,.2);c.quadraticCurveTo(.09+w*.1,.3,w*.14,.38);c.lineTo(w*.2,.47);c.stroke()}
  const g=c.createRadialGradient(-.1,-.24,.02,0,-.1,.42);g.addColorStop(0,"#fff");g.addColorStop(.28,Z.p);g.addColorStop(1,Z.p);c.fillStyle=g;c.fill(PB);if(o.f)face(c,-.15,o.f)},o.a);
const stoneAt=(Z,X,Y,o={})=>put(X,Y,Z.u*(o.s||1),o.r||0,c=>{c.translate(0,.38);c.scale(o.sx||1,o.sy||1);c.translate(0,-.38);c.fillStyle=Z.sf;c.fill(PS);c.strokeStyle=Z.s;c.lineWidth=.06;c.lineJoin="round";c.stroke(PS);if(o.f)face(c,.06,{q:K.l?"#1b1c1e":"#f3efe6",...o.f})},o.a);
const dust=(Z,X,Y,k,p=1)=>{if(k<=0||k>=1)return;for(const e of[-1,-.6,.6,1])dot(X+e*Z.u*(.25+.5*out(k))*p,Y+Z.u*(.36-.18*bump(k)*Math.abs(e)),Z.u*.075*(1-k*.5)*p,(1-k)*.8,Z.s)};
const blink=(t,i)=>{const z=(t+i*317)%2300;return z<130?Math.abs(z-65)/65:1};
// The balloons nearest to a stone (up to nine) gather above it, their strings tighten, they carry it once round over the board and bring it home, then every balloon flies back to its place
const make=()=>{const Z=S(),u=Z.u,mx=(Z.x0+Z.x1)/2,my=(Z.y0+Z.y1)/2,H=by(Z.T,o=>Math.abs(o.X-mx)-(o.Y-Z.y0)*.6+(o.r?1e4:0))[0];if(!H||!Z.B.length)return{d:0,f(){}};const T=Z.T.filter(o=>o!==H),B=by(Z.B,o=>Math.hypot(o.X-H.X,o.Y-H.Y)),N=Math.min(B.length,9),A=B.slice(0,N);
  const L=A.map((o,i)=>{const r=Math.sqrt(i+.3)*.31,a=i*2.4;return{o,dx:Math.cos(a)*r*1.15,dy:-1.45-.3*Math.sin(a)*Math.sqrt(i+.3)-.25,t:i*70}});
  const top=Z.y0+u*2.2,R=(Z.x1-Z.x0)/2-u*.9,UP=1500,DN=4300;const FL=[H,...A],turn=a=>((a+Math.PI)%PI2+PI2)%PI2-Math.PI;
  const at=t=>{if(t<UP)return[H.X,H.Y];if(t>=DN)return[H.X,H.Y];const k=io((t-UP)/(DN-UP)),a=k*PI2;const wx=mix(H.X,mx,Math.min(1,bump(k)*1.6)),lift=Math.min(1,bump(k)*1.35);return[cl(wx+Math.sin(a)*R*.85,Z.x0+u,Z.x1-u),mix(H.Y,mix(top,my,.25+.25*Math.cos(a*2)),io(lift))]};
  return{d:5300,f(t){const al=Math.min(cl(t/180),cl((5300-t)/180));FL.forEach(o=>op(o.g,1-al));const pull=t>1100&&t<UP?Math.sin(t/28)*.03*u:0,[X,Y]=at(t),vx=(at(t+40)[0]-X)/u,fly=t>UP&&t<DN,ld=(t-DN)/420,bk=(t-DN-60);
    T.forEach((o,i)=>{const h=t>DN?.5*bump((t-DN-120-i*35)/330):0;mv(o.g,{y:-h*u*.5})});
    L.forEach((b,i)=>{const go=io((t-150-b.t)/750),back1=io((bk-b.t*.25)/560),sw=Math.sin(t/260+i)*.05;let x=mix(b.o.X,X+(b.dx-vx*1.2+sw)*u,go),y=mix(b.o.Y,Y+b.dy*u+pull,go);x=mix(x,b.o.X,back1);y=mix(y,b.o.Y,back1);
      const str=go>.95&&bk<0?1:0;if(str)line([[x,y+u*.2],[X+u*.02,Y-u*.24]],u*.035,.9,Z.p);b.x=x;b.y=y;b.s=str;const h=turn(b.o.r);b.r=go<1?mix(h,-vx*.5,go):mix(-vx*.5,h,back1)});
    L.slice().reverse().forEach((b,i)=>balloonAt(Z,b.x,b.y,{n:b.s,r:b.r,a:al,w:Math.sin(t/200+i)*.6*cl(t/400)*cl((5250-t)/300)}));
    const m=t<900?-1:fly?1:t>=DN?1:-1,sq=ld>0&&ld<1?1-.22*bump(ld):1,st=t>1100&&t<UP?1.07:1;stoneAt(Z,X,Y+pull,{a:al,r:vx*.55+(H.r?Math.PI:0),sy:sq*st,sx:2-sq*st,f:{m,k:cl((t-350)/200)*blink(t,1)*cl((5250-t)/150),lx:cl(vx*6,-1,1),ly:t<UP?-1:fly?.6:0}});dust(Z,H.X,H.Y,ld,1.3)}}};
