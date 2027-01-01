// Schiebung (Jo, 2027-01-01: "kran"): a golden crane brings the last piece of the picture and drops it into the gap; boards with numbers get a golden star
const S=()=>{const sv=q("#brd svg.sb")[0],M=map(sv),d=sv.dataset,W0=+d.w,H0=+d.h,[x0,y0]=M(+d.ox,+d.oy),u=M(+d.ox+ +d.u,0)[0]-x0,X=x=>x0+x*u,Y=y=>y0+y*u;
  const T=q("#brd .tl").map(e=>{const a=e.dataset,x=+a.x,y=+a.y,w=+a.w||1,h=+a.h||1;const g=W(e);g._b={x:+d.ox+x*d.u,y:+d.oy+y*d.u,width:w*d.u,height:h*d.u};return{g,x,y,w,h,cx:X(x+w/2),cy:Y(y+h/2),last:e.classList.contains("last")}}),last=T.find(o=>o.last);
  // the gap: of the last piece of a picture, otherwise the free cell
  let G=last;if(!G){const on=new Set(T.flatMap(o=>[...Array(o.w*o.h).keys()].map(i=>o.x+i%o.w+(o.y+(i/o.w|0))*W0)));let c=W0*H0-1;while(c>0&&on.has(c))c--;G={x:c%W0,y:c/W0|0,w:1,h:1};G.cx=X(G.x+.5);G.cy=Y(G.y+.5)}
  return{u,W:W0,H:H0,X,Y,T,A:T.filter(o=>!o.last),last,G,pic:!!last,x0,y0,x1:X(W0),y1:Y(H0),at:(x,y)=>T.find(o=>x>=o.x&&x<o.x+o.w&&y>=o.y&&y<o.y+o.h)}};
const GO=()=>K.l?["#e0ac28","#a26d00"]:["#ffe9b0","#d99a2e"],DK=()=>K.l?"#6d4800":"#8a5f16";
const gold=(X,Y,s,r,m,f)=>{if(s<=0)return;const c=E.x,[a,b]=GO();c.save();c.translate(X,Y);c.rotate(r);c.scale(s*(m||1),s);const g=c.createLinearGradient(0,-.5,0,.5);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=c.strokeStyle=g;c.lineCap=c.lineJoin="round";f(c,a,b,g);c.restore();c.globalAlpha=1};
const el=(c,x,y,a,b,r=0)=>{c.beginPath();c.ellipse(x,y,a,b,r,0,PI2);c.fill()};
const burst=(X,Y,r,z,n=9)=>{if(z<=0||z>=1)return;glow(X,Y,r*1.1,.7*(1-z));for(let a=0;a<n;a++){const w=a*PI2/n+.2;star(X+Math.cos(w)*r*out(z),Y+Math.sin(w)*r*out(z)+r*.3*z*z,r*.24*(1-z),1,K.h,z*2)}};
const kran=()=>{const Z=S(),{u,G}=Z,T=500,D1=1700,rel=T+D1+250,fall=330,zu=rel+fall,D=zu+2000,gw=G.w*u,gh=G.h*u,top=Z.y0-u*.3,sx=G.cx>(Z.x0+Z.x1)/2?Z.x0+u*.5:Z.x1-u*.5,hang=G.cy-u*1.02;
  const claw=(X,Y,r,op)=>{const c=E.x;line([[X-Math.sin(r)*-0,-16],[X,Y-u*.62]],u*.035,.9,K.l?"#8b7a52":"#b9a77c");gold(X,Y,u,r,1,(c,l,d,g)=>{c.beginPath();c.roundRect(-.16,-.72,.32,.17,.05);c.fill();c.lineWidth=.075;c.strokeStyle=g;for(const m of[-1,1]){c.beginPath();c.moveTo(m*.1,-.58);c.lineTo(m*(.42+.16*op)*G.w,-.42);c.lineTo(m*(.53+.16*op-(G.w-1)*-.5),-.2);c.stroke();c.beginPath();c.moveTo(m*(.53+.16*op+(G.w-1)*.5),-.2);c.lineTo(m*(.44+.2*op+(G.w-1)*.5),-.02);c.stroke()}c.fillStyle=DK();c.beginPath();c.arc(0,-.635,.035,0,PI2);c.fill()})};
  const stein=(X,Y,r,a,s=1)=>gold(X,Y,u*.94*s,r,1,(c,l,d,g)=>{c.globalAlpha=a;c.beginPath();c.roundRect(-.5,-.5,1,1,.055);c.fill();c.strokeStyle=l;c.lineWidth=.03;c.beginPath();c.roundRect(-.44,-.44,.88,.88,.09);c.stroke();c.fillStyle=DK();c.beginPath();for(let i=0;i<10;i++){const e=-Math.PI/2+i*Math.PI/5,q=i%2?.12:.28;c[i?"lineTo":"moveTo"](Math.cos(e)*q,Math.sin(e)*q+.01)}c.closePath();c.fill()});
  return{d:D,f(t){Z.A.forEach(o=>{const d=Math.hypot(o.cx-G.cx,o.cy-G.cy)/u,dx=(o.cx-G.cx)/u/(d||1),dy=(o.cy-G.cy)/u/(d||1),z=t-zu-d*55,p=bump(z/330),z0=(t-(o.x+Z.H-o.y)*45)/360,k=Math.exp(-Math.max(0,z)/260)*Math.sin(Math.max(0,z)/55)*(z>0?1:0);mv(o.g,{x:dx*u*.05*k,y:-u*.2*p*Math.max(.3,1-d*.12)+dy*u*.05*k,s:1-.06*bump(z0)})});
    const a=io((t-120)/(T+D1*.55)),low=io((t-T-D1*.25)/(D1*.72)),X=mix(sx,G.cx,a),v=Math.cos(cl((t-120)/(T+D1))*9.5)*(1-low*.9)*.2*(1-cl((t-rel)/300)),Y0=mix(top-u*1.3,top+u*.75,io(t/500)),Y=t<rel?mix(Y0,hang,low):mix(hang,-u*1.9,io((t-rel-150)/700)),op=t<rel?0:io((t-rel)/160),q=t<rel?0:cl((t-rel)/fall),b=t>zu?Math.abs(Math.sin((t-zu)/95))*Math.exp(-(t-zu)/130)*.1*u:0,py=t<rel?Y+u*(.0)+gh*.5-u*.5+u*.28:mix(hang+gh*.5-u*.5+u*.28,G.cy,q*q)-b,px=t<rel?X-Math.sin(v)*u*.28:G.cx;
    const ab=cl((D-t)/350);if(Z.last)mv(Z.last.g,{x:px-G.cx,y:py-G.cy,r:t<rel?v*57:0,a:cl(t/200)});else stein(px,py,t<rel?v:0,cl(t/200)*ab);if(t<rel+900)claw(X,Y,v,op);
    for(const m of[-1,1])for(let i=0;i<4;i++){const z=(t-zu)/520;if(z>0&&z<1)dot(G.cx+m*(gw*.5+u*.16*i*out(z)+u*.2*out(z)),G.cy+gh*.45-u*.13*i*bump(z),u*.05*(1-z*.5),(1-z)*.8,K.h)}
    burst(G.cx,G.cy,u*1.2,(t-zu-80)/1000,11);const sh=(t-zu-350)/1000;if(sh>0&&sh<1){const c=E.x;c.save();c.beginPath();for(const o of[...Z.A,G])c.roundRect(Z.X(o.x)+u*.03,Z.Y(o.y)+u*.03,o.w*u-u*.06,o.h*u-u*.06,u*.05);c.clip();sheen(sh,{x:Z.x0,y:Z.y0,w:Z.x1-Z.x0,h:Z.y1-Z.y0},.45,.16,K.l?"#fff3c4":"#ffe9b0");c.fillRect(Z.x0,Z.y0,Z.x1-Z.x0,Z.y1-Z.y0);c.restore()}}}};
// Boards with a picture (Jo, 2027-01-01: "zwei mit dem Pinselstrich", "bei Zahlen behalten wir den Kran"): the tiles join, a brush paints a frame around the picture and then an easel, half sideways, where the picture stands small.
// Everything after the joining is drawn in a small 3D space: x right, y down, z away; unit = longer side of the board.
const pinsel=(()=>{const rgb=c=>{c=c.trim();if(c[0]==="#"){if(c.length<7)c="#"+[...c.slice(1)].map(a=>a+a).join("");return[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)).join()}return c.match(/[\d.]+/g).slice(0,3).join()},css=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const SHADE=(p,v)=>{v=cl(v)*(p.length-1);const i=Math.min(p.length-2,v|0),k=v-i;return"rgb("+p[i].map((c,j)=>Math.round(mix(c,p[i+1][j],k))).join()+")"};
const GOLD=()=>K.l?[[92,60,0],[150,104,10],[200,148,34],[238,200,96]]:[[104,70,18],[176,124,40],[226,170,70],[255,236,186]],NUSS=()=>K.l?[[62,38,22],[104,66,38],[150,100,62],[190,140,98]]:[[48,31,20],[92,60,38],[142,98,64],[196,150,108]];
const st=(t,a,d)=>cl((t-a)/d);
const S=()=>{const sv=q("#brd svg.sb")[0],M=map(sv),d=sv.dataset,W0=+d.w,H0=+d.h,[x0,y0]=M(+d.ox,+d.oy),u=M(+d.ox+ +d.u,0)[0]-x0,T=q("#brd .tl").map(e=>{const a=e.dataset;return{x:+a.x,y:+a.y,w:+a.w||1,h:+a.h||1,last:e.classList.contains("last")}}),on=new Set(T.flatMap(o=>[...Array(o.w*o.h).keys()].map(i=>o.x+i%o.w+(o.y+(i/o.w|0))*W0)));
  for(let c=0;c<W0*H0;c++)if(!on.has(c))T.push({x:c%W0,y:c/W0|0,w:1,h:1,last:true,star:true});
  const mx=Math.max(W0,H0),k=Math.round(720/mx),tx=document.createElement("canvas");tx.width=W0*k;tx.height=H0*k;const c=tx.getContext("2d"),us=sv.querySelector(".tl use");c.imageSmoothingQuality="high";
  const pic=us&&document.querySelector(us.getAttribute("href"));let fertig=!pic;
  if(pic){const im=new Image(),go=()=>{const s=mx*k;c.drawImage(im,(tx.width-s)/2,(tx.height-s)/2,s,s);fertig=true};im.onload=go;im.src=pic.getAttribute("href");if(im.complete&&im.naturalWidth)go()}
  const U=mx*u;
  return{sv,u,U,T,tx,k,mx,ha:W0/mx/2,hb:H0/mx/2,cx:x0+W0*u/2,cy:y0+H0*u/2,ok:()=>fertig}};
// ---- space ----
const FL=.475;
const room=Z=>{const pj=([x,y,z])=>{const k=3/(3+z);return[Z.cx+x*k*Z.U,Z.cy+y*k*Z.U,k*Z.U]};
  const loc=(p,a,b,c=0)=>{const s=p.s??1,r=p.rol||0,t=p.pit||0,w=p.yaw||0;a*=s;b*=s;c*=s;if(r){const e=a*Math.cos(r)-b*Math.sin(r);b=a*Math.sin(r)+b*Math.cos(r);a=e}const y=b*Math.cos(t)+c*Math.sin(t),z=c*Math.cos(t)-b*Math.sin(t);return[p.x+a*Math.cos(w)-z*Math.sin(w),p.y+y,(p.z||0)+a*Math.sin(w)+z*Math.cos(w)]};
  const at=(p,a,b,c)=>pj(loc(p,a,b,c)),face=(P,f,a=1,l,w)=>{const c=E.x;if(a<=0)return;c.globalAlpha=cl(a);c.beginPath();P.forEach((e,i)=>c[i?"lineTo":"moveTo"](e[0],e[1]));c.closePath();if(f){c.fillStyle=f;c.fill()}if(l){c.strokeStyle=l;c.lineWidth=w;c.lineJoin="round";c.stroke()}c.globalAlpha=1};
  // the picture, upright strips so that it gets narrower towards the back
  const bild=(p,al=1)=>{const c=E.x,{tx,ha,hb}=Z,flat=Math.abs(p.yaw||0)<.004&&Math.abs(p.pit||0)<.004,n=flat?1:44,w=tx.width/n,back=Math.cos(p.yaw||0)<0;if(back){face([at(p,-ha,-hb),at(p,ha,-hb),at(p,ha,hb),at(p,-ha,hb)],K.l?"#c9b894":"#5b4a33",al);return}
    c.globalAlpha=cl(al);c.imageSmoothingQuality="high";for(let i=0;i<n;i++){const a=-ha+2*ha*i/n,b=a+2*ha/n,A=at(p,a,-hb),B1=at(p,b,-hb),C=at(p,a,hb),ex=i<n-1?.8*w/Math.max(.5,Math.hypot(B1[0]-A[0],B1[1]-A[1])):0;c.save();c.transform((B1[0]-A[0])/w,(B1[1]-A[1])/w,(C[0]-A[0])/tx.height,(C[1]-A[1])/tx.height,A[0],A[1]);const sw=Math.min(w+ex,tx.width-i*w);c.drawImage(tx,i*w,0,sw,tx.height,0,0,sw,tx.height);c.restore()}c.globalAlpha=1};
  // the thickness of the frame, seen at its left and lower side
  const dick=(p,d,pal,t=.05)=>{if(Math.cos(p.yaw||0)<.1)return;const{ha,hb}=Z,a=-ha-d,b=hb+d;if((p.yaw||0)>.01)face([at(p,a,-hb-d,-.01),at(p,a,b,-.01),at(p,a,b,t),at(p,a,-hb-d,t)],SHADE(pal,.14));if((p.yaw||0)<-.01)face([at(p,-a,-hb-d,-.01),at(p,-a,b,-.01),at(p,-a,b,t),at(p,-a,-hb-d,t)],SHADE(pal,.1))};
  // a piece of wood from A to B, u: how far it is there
  const holz=(A,B,w0,w1,pal,u=1,v=.62,al=1)=>{if(u<=0||al<=0)return;const P=pj(A),Q=pj([0,1,2].map(i=>mix(A[i],B[i],cl(u)))),dx=Q[0]-P[0],dy=Q[1]-P[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l,a=w0*P[2]/2,b=mix(w0,w1,cl(u))*Q[2]/2,c=E.x,lt=nx+ny*.6<0?1:-1,g=c.createLinearGradient(P[0]+nx*a*lt,P[1]+ny*a*lt,P[0]-nx*a*lt,P[1]-ny*a*lt);g.addColorStop(0,SHADE(pal,v+.34));g.addColorStop(.3,SHADE(pal,v));g.addColorStop(1,SHADE(pal,v-.42));
    face([[P[0]+nx*a,P[1]+ny*a],[Q[0]+nx*b,Q[1]+ny*b],[Q[0]-nx*b,Q[1]-ny*b],[P[0]-nx*a,P[1]-ny*a]],g,al);dot(Q[0],Q[1],b*.98,al,SHADE(pal,v-.05));dot(P[0],P[1],a*.98,al,SHADE(pal,v-.05))};
  // a stroke of a dry brush along the points L (already on the canvas, third value = scale)
  const strich=(L,w,pal,u=1,seed=1,v=.6)=>{if(u<=0)return;const N=L.length-1,c=E.x,nb=11;c.lineCap="round";for(let j=0;j<nb;j++){const h=Math.sin(seed*12.9+j*78.2)*43758.5,f=h-Math.floor(h),e=(j-(nb-1)/2)/nb,ua=.02*f,ub=cl(u-(.02+.07*f)*(u>=1?.6:0));if(ub<=ua)continue;c.strokeStyle=SHADE(pal,v+.34-j/nb*.62+(f-.5)*.22);c.globalAlpha=.72+.28*f;c.beginPath();let first=true;const m=Math.max(2,Math.ceil((ub-ua)*N*3));for(let i=0;i<=m;i++){const z=mix(ua,ub,i/m)*N,a=Math.min(N-1,z|0),k=z-a,P=L[a],Q=L[a+1],l=Math.hypot(Q[0]-P[0],Q[1]-P[1])||1,W1=w*mix(P[2],Q[2],k),o=e*W1+Math.sin(z*1.7+j*2.1+seed)*W1*.035,x=mix(P[0],Q[0],k)-(Q[1]-P[1])/l*o,y=mix(P[1],Q[1],k)+(Q[0]-P[0])/l*o;c[first?"moveTo":"lineTo"](x,y);first=false}c.lineWidth=w*L[0][2]/nb*(1.1+.9*f);c.stroke()}c.globalAlpha=1};
  const boden=(x,y,r,a)=>{if(a<=0)return;const c=E.x,P=pj([x,y,0]),R=r*Z.U;c.save();c.translate(P[0],P[1]);c.scale(1,.2);const g=c.createRadialGradient(0,0,0,0,0,R);g.addColorStop(0,`rgba(0,0,0,${(K.l?.3:.62)*a})`);g.addColorStop(1,"rgba(0,0,0,0)");c.fillStyle=g;c.beginPath();c.arc(0,0,R,0,PI2);c.fill();c.restore()};
  const licht=a=>{if(a<=0)return;const c=E.x,X=Z.cx,Y=Z.cy-.06*Z.U,R=.62*Z.U,g=c.createRadialGradient(X,Y,0,X,Y,R),s=rgb(K.g);g.addColorStop(0,`rgba(${s},${.3*a})`);g.addColorStop(.55,`rgba(${s},${.1*a})`);g.addColorStop(1,`rgba(${s},0)`);c.fillStyle=g;c.fillRect(X-R,Y-R,2*R,2*R)};
  return{pj,loc,at,face,bild,dick,holz,strich,boden,licht}};
const mixP=(A,B,u)=>{const r={};for(const k of["x","y","z","yaw","pit","rol","s"]){const d=k==="s"?1:0;r[k]=mix(A[k]??d,B[k]??d,u)}return r};
const funken=(X,Y,r,z,n=10)=>{if(z<=0||z>=1)return;glow(X,Y,r,.55*(1-z));for(let a=0;a<n;a++){const w=a*PI2/n+.3;star(X+Math.cos(w)*r*out(z),Y+Math.sin(w)*r*.8*out(z)+r*.35*z*z,r*.17*(1-z),1,K.h,z*2)}};
// Shared course: V(Z,R,T) gives what differs
const T1=900,T2=T1+850,T3=T2+1250,KL=.8;
const szene=V=>()=>{const Z=S(),R=room(Z),v=V(Z,R),D=T3+(v.rest||2300),e={x:v.ex||0,y:FL,z:0,yaw:v.yaw||.62,pit:.13},fw=v.fw,sz=v.sz||Math.min(.56,.5/(2*Z.hb)),ht=v.ht||.27,zc=ht+(Z.hb+fw)*sz,cc=R.loc(e,0,-zc,-.03),Ziel={x:cc[0],y:cc[1],z:cc[2],yaw:e.yaw,pit:e.pit,s:sz},Gross={x:0,y:0,s:KL};
  const ecke=Math.hypot(Z.ha,Z.hb);
  return{d:D,f(t){const ab=cl((D-t)/380),an=Z.ok()?1:0;op(Z.sv,an?1-Math.min(st(t,0,90),ab):1);if(!an)return;const c=E.x;c.save();
    if(t<T1){ // the tiles move apart a little, then snap together
      const s=mix(1,KL,io(st(t,250,600))),auf=io(st(t,0,260))*(1-back(st(t,330,430)));
      for(const o of Z.T){const a=(o.x+o.w/2)/Z.mx-Z.ha,b=(o.y+o.h/2)/Z.mx-Z.hb,k=1+.17*auf,dr=o.last?io(st(t,330,330)):1,w=o.w/Z.mx*Z.U*s,h=o.h/Z.mx*Z.U*s,X=Z.cx+a*k*Z.U*s,Y=Z.cy+b*k*Z.U*s-(1-dr)*Z.u*.8,g=1+(1-dr)*.25;c.globalAlpha=o.last?cl(dr*2):1;c.drawImage(Z.tx,o.x*Z.k,o.y*Z.k,o.w*Z.k,o.h*Z.k,X-w*g/2,Y-h*g/2,w*g+.4*(1-auf),h*g+.4*(1-auf))}c.globalAlpha=1;
      const z=st(t,620,280);if(z>0&&z<1){const w=2*Z.ha*Z.U*s,h=2*Z.hb*Z.U*s;rr(Z.cx-w/2,Z.cy-h/2,w,h,2,.28*(1-z),"#fff")}}
    else{const fr=st(t,T1,T2-T1),fl=st(t,T2,T3-T2),p=v.flug?v.flug(Gross,Ziel,fl,t):mixP(Gross,Ziel,io(fl)),b=t>T3?Math.exp(-(t-T3)/120)*Math.sin((t-T3)/38)*.006:0;p.y+=b;
      c.globalAlpha=1;R.licht(io(st(t,T2,900))*ab);R.boden(e.x+.03,FL+.004,.5,io(st(t,T2,900))*ab);
      if(ab<1)c.globalAlpha=ab;v.f({t,e,p,fr,fl,ab,c,na:t-T3});
      const sh=(t-T3-250)/1000;if(sh>0&&sh<1&&!v.stumpf){c.save();c.beginPath();const{ha,hb}=Z;[[-ha,-hb],[ha,-hb],[ha,hb],[-ha,hb]].forEach((q,i)=>{const P=R.at(p,q[0],q[1]);c[i?"lineTo":"moveTo"](P[0],P[1])});c.clip();const A=R.at(p,-ha,-hb),B1=R.at(p,ha,hb);sheen(sh,{x:A[0],y:A[1],w:B1[0]-A[0],h:B1[1]-A[1]},.42,.16);c.fillRect(0,0,Z.cx*2+40,Z.cy*2+40);c.restore()}}
    c.restore();
    // at the end the solved board comes back
    if(ab<1){c.save();c.globalCompositeOperation="destination-out";c.globalAlpha=1-ab;c.fillRect(-40,-40,Z.cx*2+200,Z.cy*2+200);c.restore()}}}};

// Brush: it paints the frame around the picture and then the easel, all with dry strokes
return szene((Z,R)=>{const G=GOLD(),fw=.1,{ha,hb}=Z,m=.045;
  const weg=p=>{const P=[],n=9,C=[[-ha-m-.02,-hb-m],[ha+m,-hb-m],[ha+m,hb+m],[-ha-m,hb+m],[-ha-m,-hb-m-.035]];for(let s=0;s<4;s++)for(let i=s?1:0;i<=n;i++)P.push(R.at(p,mix(C[s][0],C[s+1][0],i/n),mix(C[s][1],C[s+1][1],i/n),-.012));return P.map(a=>[a[0],a[1],a[2]*p.s])};
  const B=(x,y,r,s,al)=>{if(al<=0)return;const c=E.x;c.save();c.translate(x,y);c.rotate(r);c.scale(s,s);c.globalAlpha*=al;let g=c.createLinearGradient(-.06,0,.06,0);g.addColorStop(0,SHADE(G,1));g.addColorStop(1,SHADE(G,.2));c.fillStyle=g;c.beginPath();c.moveTo(-.075,-.2);c.bezierCurveTo(-.12,-.1,-.05,-.03,0,0);c.bezierCurveTo(.05,-.03,.12,-.1,.075,-.2);c.fill();c.fillStyle=K.l?"#8b8f99":"#c9ccd4";c.fillRect(-.075,-.33,.15,.14);c.fillStyle=K.l?"#5f636e":"#8d919b";c.fillRect(.02,-.33,.055,.14);c.fillStyle=SHADE(NUSS(),.7);c.beginPath();c.moveTo(-.07,-.33);c.bezierCurveTo(-.09,-.6,-.03,-.9,-.02,-1.12);c.lineTo(.02,-1.12);c.bezierCurveTo(.03,-.9,.09,-.6,.07,-.33);c.fill();c.restore()};
  return{fw,rest:2500,flug:(A,B1,u)=>mixP(A,B1,io(st(u,.3,.7))),f({t,e,p,fr,na}){const L=(x,h,c=0)=>R.pj(R.loc(e,x,-h,c)),fo=R.loc({...e,pit:0},.02,0,.46),W=weg(p),uf=io(st(t,T1-40,820));
    // strokes of the easel: points, width, from, length, lightness
    const Q=[[[L(0,.9,.01),R.pj([fo[0],FL-.03,fo[2]])],.03,0,150,.32],[[L(.03,.97),L(.19,.5),L(.34,.0)],.04,170,190,.55],[[L(-.02,.99),L(-.18,.5),L(-.34,-.01)],.042,380,190,.64],[[L(0,1.0,-.006),L(0,.16,-.006)],.032,590,150,.72]],q=[[L(-.33,.262,-.045),L(0,.268,-.045),L(.33,.262,-.045)],.05,960,190,.74],t0=T2-60,pr=o=>io(st(t,t0+o[2],o[3]));
    Q.forEach((o,i)=>R.strich(o[0],o[1],G,pr(o),i+3,o[4]));if(t>T2)R.dick(p,fw*.8,G,.03);R.bild(p);R.strich(W,.088,G,uf,1,.62);R.strich(q[0],q[1],G,pr(q),8,q[4]);
    // the brush is where the newest stroke ends
    let X,Y;const along=(P,u)=>{const z=cl(u)*(P.length-1),i=Math.min(P.length-2,z|0);return[mix(P[i][0],P[i+1][0],z-i),mix(P[i][1],P[i+1][1],z-i)]};
    if(t<t0)[X,Y]=along(W,uf);else{const A=[...Q,q];let i=A.findIndex(o=>t<t0+o[2]+o[3]);if(i<0)i=A.length-1;const o=A[i],a=i?along(A[i-1][0],1):along(W,1),b=along(o[0],0),prv=i?A[i-1][2]+A[i-1][3]:0,g=io(st(t,t0+prv,Math.max(1,o[2]-prv)));[X,Y]=t<t0+o[2]?[mix(a[0],b[0],g),mix(a[1],b[1],g)-Z.U*.03*bump(g)]:along(o[0],pr(o))}
    // at last it lies down on the shelf
    const zz=io(st(t,t0+1190,420)),P=L(.1,.305,-.07);B(mix(X,P[0],zz),mix(Y,P[1],zz)-Z.U*.1*bump(zz),mix(.5+Math.sin(t/90)*.08*(1-zz),-1.64,zz),Z.U*mix(.3,.24,zz),cl((t-T1+200)/200));
    for(let i=0;i<10;i++){const z=st(t,T3+i*35,700),a=i*2.4,S0=R.at(p,0,hb);if(z>0&&z<1)dot(S0[0]+Math.cos(a)*Z.U*.3*out(z),S0[1]-Math.abs(Math.sin(a))*Z.U*.16*bump(z)+Z.U*.05*z,Z.U*.011*(1-z*.6),1-z,SHADE(G,.5+.5*(i%3)/2))}}}});
})();
const make=s=>q("#brd .tl use")[0]?pinsel(s):kran(s);
