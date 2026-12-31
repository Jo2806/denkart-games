// Auftrieb: a wave runs over the board. Every balloon is pulled back and shoots up to its place again, every stone hops and lands with a little dust. Then violet balloons rise (Jo, 2026-12-31: balloons are violet) over the board.
const FB=new Path2D("M0-.42C.2-.42 .29-.27 .29-.12C.29 .06 .13 .18 .05 .23H-.05C-.13 .18-.29 .06-.29-.12C-.29-.27-.2-.42 0-.42Z");
const FV=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const bigB=(X,Y,s,t,i,a)=>{if(a<=0)return;const c=E.x,w=Math.sin(t/420+i*1.7);c.save();c.globalAlpha=cl(a);c.translate(X,Y);c.rotate(w*.09);c.scale(s,s);
  const q=FV("--c-ba");c.strokeStyle=q;c.lineWidth=.035;c.lineCap="round";c.beginPath();c.moveTo(0,.23);c.quadraticCurveTo(.1*w,.42,-.06*w,.6);c.quadraticCurveTo(-.14*w,.74,.03*w,.9);c.stroke();
  const g=c.createRadialGradient(-.1,-.22,.02,0,-.1,.42);g.addColorStop(0,K.w);g.addColorStop(.3,q);g.addColorStop(1,q);c.fillStyle=g;c.fill(FB);c.restore();c.globalAlpha=1};
const make=s=>{const u=CS,n=P.n,D=cells("#brd .fui").map(o=>{const c=+o.e.dataset.c,v=P.val[c],d=dirOf(P,c,v);return{...o,g:W(o.e),v,dx:d==="r"?1:0,dy:d==="u"?-1:d==="d"?1:0,t:(c%n+(c/n|0)*.35)/(n*1.35)*1000}});
  // Seven balloons across the board, not all at once
  const G=[...Array(7).keys()].map(i=>({x:s.w*(.1+.8*((i*3)%7)/6),t:1250+i*210,k:u*(1.25+.35*((i*5)%4)/3)*(n>8?1.35:1),D:1750+((i*4)%5)*90})),end=Math.max(...G.map(g=>g.t+g.D));
  return{d:end,f(t){D.forEach(o=>{const z=t-o.t,a=io(z/260)*.34,b=z>260?back((z-260)/300):0,k=z<260?a:.34*(1-b),L=cl((z-430)/420);mv(o.g,{x:-o.dx*k*u,y:-o.dy*k*u,s:1+.1*bump((z-420)/300)});
      if(z>430&&L<1){const X=o.cx+o.dx*u*.4,Y=o.cy+o.dy*u*.42;if(o.v===2)for(const q of[-1,1])dot(X+q*u*(.2+.34*L),Y-o.dy*u*.12*bump(L),u*.055*(1-L*.5),(1-L)*.8);else ring(X-o.dx*u*.1,Y-o.dy*u*.1,u*(.12+.3*L),1.6,(1-L)*.8,K.h)}});
    G.forEach((g,i)=>{const z=(t-g.t)/g.D;if(z<=0||z>=1)return;const Y=mix(s.h+g.k*.4,-g.k*.6,z*z*.35+z*.65),X=g.x+Math.sin(t/520+i*2)*u*.22;glow(X,Y-g.k*.1,g.k*.6,.35*fade(z,1,.12,.2));bigB(X,Y,g.k,t,i,fade(z,1,.1,.18))})}}};
