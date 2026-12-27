// Verschmelzen: "Zahlen gleiten heim". Die kleinen Zahlen gleiten noch einmal auf ihren Wegen in die Goldfelder.
const gat=()=>{const g=geom(P,...ROOM()),f=map(E.B.querySelector("svg")),o=f(0,0)[0],k=f(1,0)[0]-o,h=g.u*(P.hx?.445:.425)*k,c=i=>f(g.X(i),g.Y(i)),to={};R.L.forEach(m=>to[m[0]]=m[1]);
  const S=[];P.a.forEach((v,i)=>{if(v<0)return;const p=[i];let e=i,n=0;while(to[e]!=null&&n++<40)p.push(e=to[e]);if(p.length>1)S.push({v,r:e,p:poly(p.map(c))})});
  const T=[...new Set([...P.T.map(t=>t.r).filter(r=>r!=null),...S.map(s=>s.r)])].map(r=>{const e=q('[data-c="'+r+'"]')[0],[X,Y]=c(r);return{r,X,Y,h,e:e&&W(e)}});return{T,S}};
const frame=(o,g,a)=>{const h=o.h+g;if(P.hx)line([...Array(7)].map((_,i)=>[o.X+h*1.13*Math.sin(i*Math.PI/3),o.Y-h*1.13*Math.cos(i*Math.PI/3)]),2.4,a);else rr(o.X-h,o.Y-h,2*h,2*h,o.h*.47+g*.6,a,K.g,2.4)};
const make=()=>{const Z=gat(),m=Math.max(...Z.S.map(s=>s.p.n),1);return{d:2700,f(t){Z.S.forEach(s=>{const L=700+900*s.p.n/m,u=(t-(1-s.p.n/m)*500)/L;if(u>0&&u<1){const p=s.p.at(io(u)*s.p.n);glow(p[0],p[1],20,.55*fade(u,1,.15,.15));text(String(s.v),p[0],p[1],mix(20,15,u),fade(u,1,.12,.12),K.h)}});
  Z.T.forEach((o,i)=>{const u=(t-1500-i*Math.min(90,600/Z.T.length))/620,b=bump(u);if(o.e)mv(o.e,{s:1+.14*b});frame(o,5*u,b*.9)})}}};
