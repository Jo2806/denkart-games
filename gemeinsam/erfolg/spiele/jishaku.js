// Magnete: every magnet spins once, like a wave from the middle. The iron filings rise, turn golden and gather to a big horseshoe magnet; it pulls at the magnets of the board, then the filings fly home
const make=()=>{const sv=q("svg")[0],M=map(sv),[a0,b0]=M(0,0),u=M(1,0)[0]-a0,G=P.g0,[bx,by0]=M(G.ox,G.oy),cx=bx+G.bw*u/2,cy=by0+G.bh*u/2,R=Math.min(G.bw,G.bh)*u*.235,wd=R*.46,leg=R*1.05,oy=-leg*.38,LN=2*leg+Math.PI*R,D=5400,UP=900,GO=2050,OFF=3900,HOME=5000;
  const two=new Set(tilesOf(P).filter(z=>z.two).map(z=>z.c)),T=q(".mgt").map(e=>{const c=+e.dataset.c,b=box(e);return{e:two.has(c)?null:W(e),x:b.cx-cx,y:b.cy-cy}}).filter(o=>o.e),far=Math.max(1,...T.map(o=>Math.hypot(o.x,o.y)));
  // A place in the horseshoe: s along it from 0 to 1, o across from -1 to 1. Returns x, y, direction
  const shoe=(s,o)=>{const l=s*LN,r=R+o*wd/2;if(l<leg)return[cx-r,cy+oy+leg-l,-Math.PI/2];if(l>LN-leg)return[cx+r,cy+oy+l-(LN-leg),Math.PI/2];const a=Math.PI+(l-leg)/R;return[cx+Math.cos(a)*r,cy+oy+Math.sin(a)*r,a+Math.PI/2]};
  const F=field(P,P.val).map((f,i)=>{const[X,Y]=M(G.ox+f.x,G.oy+f.y),s=rnd(),o=rnd()*1.7-.85,[tx,ty,ta]=shoe(s,o);return{X,Y,a:f.a,l:u*[.055,.068,.078][f.k],tx,ty,ta,s,t:UP+Math.hypot(X-cx,Y-cy)/(far+u)*520+rnd()*160,z:(rnd()-.5)*2,b:rnd()*420}}),fil=q(".fil")[0],v=n=>getComputedStyle(sv).getPropertyValue(n).trim(),c0=v("--mg-f"),C1=v("--c-pa"),C2=v("--c-pb"),C3=v("--c-pc");
  const path=(x,s0,s1,w)=>{x.lineWidth=w;x.beginPath();for(let i=0;i<=40;i++){const[X,Y]=shoe(mix(s0,s1,i/40),0);i?x.lineTo(X,Y):x.moveTo(X,Y)}x.stroke()};
  const solid=(a,t)=>{if(a<=0)return;const x=E.x,tip=.13;x.save();x.globalAlpha=cl(a);x.lineCap="butt";x.lineJoin="round";x.strokeStyle="rgba(0,0,0,.35)";x.save();x.translate(u*.05,u*.12);path(x,0,1,wd*1.06);x.restore();
    const g=x.createLinearGradient(cx-R,cy-R,cx+R,cy+R);g.addColorStop(0,C1);g.addColorStop(.3,C2);g.addColorStop(.7,C2);g.addColorStop(1,C3);x.strokeStyle=C3;path(x,0,1,wd);x.strokeStyle=g;path(x,0,1,wd*.9);
    const h=x.createLinearGradient(cx-R-wd,0,cx+R+wd,0);h.addColorStop(0,"#fff");h.addColorStop(.5,"#aab0ba");h.addColorStop(1,"#eef0f4");x.strokeStyle=h;path(x,0,tip,wd);path(x,1-tip,1,wd);
    x.globalAlpha=cl(a)*.35;x.strokeStyle="#fff";x.lineCap="round";x.lineWidth=wd*.1;x.beginPath();for(let i=0;i<=30;i++){const[X,Y]=shoe(mix(.2,.72,i/30),.52);i?x.lineTo(X,Y):x.moveTo(X,Y)}x.stroke();x.restore();
    // A light runs along it, and lines of force stand at its two ends
    const v=(t-GO-150)/900;if(v>0&&v<1){const[X,Y]=shoe(mix(.05,.95,v),0);glow(X,Y,wd*1.1,a*bump(v),"#ffffff")}
    for(let i=0;i<4;i++){const p=((t/900+i/4)%1),y=cy+oy+leg+u*.12+p*R*.75,r=R*(1-p*.1);line(Array.from({length:17},(_,j)=>{const k=j/16;return[mix(cx-r,cx+r,k),y+Math.sin(Math.PI*k)*R*(.12+.3*p)]}),u*.035,a*.7*bump(p),K.h)}};
  return{d:D,f(t){
    const on=io((t-GO)/350)*(1-io((t-OFF)/350)),sh=on*(1+.12*Math.sin(t/70));if(fil)op(fil,1-cl((t-UP+150)/150)*(1-cl((t-HOME-120)/200)));
    for(const o of T){const d=Math.hypot(o.x,o.y)||1,v=(t-d/far*650)/620,w=io(v)*360,p=sh*u*.17*(1-.45*d/far),e=(t-OFF-d/far*260)/420;mv(o.e,{r:v<1?w:sh*3*Math.sin(t/85+d),s:1+.1*bump(v)+.06*bump(e),x:-o.x/d*p,y:-(o.y-R*.5)/d*p})}
    solid(on,t);
    const x=E.x;if(t>UP-150&&t<HOME+320){x.lineCap="round";x.lineWidth=u*.036;const inA=cl((t-UP+150)/150)*cl((HOME+320-t)/200);
      for(const[c,gold]of[[c0,0],[C2,1]]){x.strokeStyle=c;x.globalAlpha=1;x.beginPath();for(const f of F){const go=io((t-f.t)/720),bk=io((t-OFF-f.b)/640),k=go*(1-bk);if((k>.3)!==!!gold)continue;if(on>.96&&bk<=0)continue;const sw=Math.sin(Math.PI*(bk>0?bk:go)),dx=f.tx-f.X,dy=f.ty-f.Y,X=mix(f.X,f.tx,k)-dy*sw*.35*(f.z>0?1:-1)+f.z*sw*u,Y=mix(f.Y,f.ty,k)+dx*sw*.35*(f.z>0?1:-1)-sw*u*.6,a=mix(f.a,f.ta,k)+sw*f.z*4,c=Math.cos(a)*f.l*(1+.5*k),s=Math.sin(a)*f.l*(1+.5*k);x.moveTo(X-c,Y-s);x.lineTo(X+c,Y+s)}x.globalAlpha=inA;x.stroke()}x.globalAlpha=1}
    for(let i=0;i<7;i++){const v=(t-GO-i*190)/620,[X,Y]=shoe((i*.37+.11)%1,i%2?.7:-.6);star(X,Y,u*.42*bump(v),bump(v),K.w,v)}}}};
