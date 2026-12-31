// Datenring: "Schmuckring" (Jo, 2026-12-31, 3 of 5 drafts). Der Ring springt vom Spielfeld und wird zu einem echten Ring mit Diamant, die Rechner sitzen als kleine Steine darin. Er funkelt einmal und federt zurück.
const diamond=(X,Y,s)=>{const x=E.x;x.save();x.translate(X,Y);x.scale(s,s);x.lineJoin="round";x.strokeStyle="#ffffff";x.lineWidth=.018;
  for(const[c,p]of[["#f4fbff",[[-.28,-.42],[.28,-.42],[.2,-.12],[-.2,-.12]]],["#cfe9fa",[[-.28,-.42],[-.58,-.12],[-.2,-.12]]],["#b5dcf4",[[.28,-.42],[.58,-.12],[.2,-.12]]],["#9ccbea",[[-.58,-.12],[-.2,-.12],[0,.52]]],["#e3f4fd",[[-.2,-.12],[.2,-.12],[0,.52]]],["#86b9dc",[[.58,-.12],[.2,-.12],[0,.52]]]]){x.fillStyle=c;x.beginPath();p.forEach((a,i)=>x[i?"lineTo":"moveTo"](...a));x.closePath();x.fill();x.stroke()}x.restore()};
const make=()=>{const x=E.x,u=CS,sv=E.B.querySelector("svg"),f=map(sv),B0=box(sv),pd=padOf(P),X=(c,p)=>f((G.P[c][0]+pd+p[0])*CS,(G.P[c][1]+pd+p[1])*CS),r=rotOf(st),O=DR.ops(G,P),N=6,M=Math.max(200,G.n*7),D=4300;
  // The way of each ring from computer 1 on as M points at even distances, and where its computers sit (0 to 1). Zwei Ringe: two rings, one through the other
  const R=DR.look(P,G,r).CH.map(h=>{const i0=Math.max(0,h.w.findIndex(([c])=>P.num[c]===1)),w=h.w.slice(i0).concat(h.w.slice(0,i0)),Q=[],co=[];
      w.concat([w[0]]).forEach(([c,j,fw],i)=>{const[a,b]=O[c][r[c]][j],s=arc(G.K,a,b);if(P.num[c]&&i<w.length)co.push([c,Q.length-(i?0:N/2)+N/2]);const m=i===w.length?N/2:N;for(let k=i?0:N/2;k<=m;k++)Q.push(X(c,s.pt(fw?k/N:1-k/N)))});
      const p=poly(Q,u*.9),V=[];for(let k=0;k<M;k++)V.push(p.at(p.n*k/M));let ar=0;V.forEach((a,k)=>{const c=V[(k+1)%M];ar+=a[0]*c[1]-c[0]*a[1]});
      return{V,s:ar<0?-1:1,c:P.col&&P.col[co[0][0]]===1?E.css("--r1"):K.g,co:co.map(([c,i])=>{const[a,b]=X(c,arc(G.K,...O[c][r[c]][0]).m);return{c,cx:a,cy:b,at:p.L[Math.min(i,p.L.length-1)]/p.n}})}}),
    two=R.length>1,hc=document.documentElement.classList.contains("hc"),rad=Math.min(B0.w,B0.h)*(two?.25:.33),wires=q("svg.kt .w,svg.kt .ar"),cms=q("svg.kt g.cm"),ok=["--cf","--okt","--okn"].map(E.css);
  R.forEach((h,i)=>{h.cx=B0.cx+(two?(i?1:-1)*rad*.62:0);h.cy=B0.cy+rad*.12});
  // The computers are drawn on the canvas: on the board they would slip under the next tiles
  const comp=(o,X,Y,s)=>{x.save();x.translate(X,Y);x.scale(s,s);x.beginPath();x.arc(0,0,u*.235,0,PI2);for(const c of[ok[0],ok[1]]){x.fillStyle=c;x.fill()}x.strokeStyle=ok[2];x.lineWidth=u*.032;x.stroke();
    if(P.gap){x.scale(u,u);x.lineWidth=.028;x.lineJoin=x.lineCap="round";x.beginPath();x.roundRect(-.115,-.105,.23,.155,.025);x.moveTo(0,.05);x.lineTo(0,.1);x.moveTo(-.06,.1);x.lineTo(.06,.1);x.stroke()}
    else{x.font="700 "+u*(P.num[o.c]>9?.25:.29)+"px Geist,-apple-system,sans-serif";x.textAlign="center";x.textBaseline="alphabetic";x.fillStyle=ok[2];x.fillText(P.num[o.c],0,u*.103)}x.restore()};
  const at=(h,k,a)=>{const w=-Math.PI/2+h.s*k*PI2+a;return[h.cx+Math.cos(w)*rad,h.cy+Math.sin(w)*rad]},spring=v=>v>=1?1:1-Math.exp(-5.5*v)*Math.cos(v*11);
  // z: 0 = as on the board, 1 = round. sh: how much it looks like gold
  return{d:D,f(t){const on=t>120&&t<4150,z=t>2900?1-spring(cl((t-2900)/1250)):t<120?0:t<970?back((t-120)/850):1,sh=cl((t-900)/300)*cl((2900-t)/200),rot=PI2*io((t-150)/1700);
    wires.forEach(e=>op(e,on?.12:1));cms.forEach(e=>op(e,on?0:1));if(!on)return;rr(B0.x,B0.y,B0.w,B0.h,u*.1,.45*sh,K.bg);
    for(const h of R){const Q=h.V.map((p,k)=>{const c=at(h,k/M,rot);return[mix(p[0],c[0],z),mix(p[1],c[1],z)]});Q.push(Q[0]);const wd=u*(.095+.2*sh),g=z<.6?u*1.4*(1+z*3):1e9;
      if(sh>0)line(Q,wd*1.25,1,K.l?"#6b5010":"#6f5f38",g);line(Q,wd,1,h.c,g);if(sh>0&&hc)line(Q,wd,sh,"#c9a13b",g);if(sh>0)line(Q.map(p=>[p[0]-wd*.16,p[1]-wd*.16]),wd*.22,sh*.8,"#fff3cf",g);
      for(const o of h.co){const c=at(h,o.at,rot);comp(o,mix(o.cx,c[0],z),mix(o.cy,c[1],z),1-.45*sh)}
      if(sh>0){const s=rad*(two?.42:.36)*(sh<1?back(sh):1),Y=h.cy-rad-s*.3;diamond(h.cx,Y,s);
        if(t>1100)[[.62,-.75,0],[-.7,-.5,.35],[.15,-1.25,.6],[.85,-.1,.2]].forEach(([i,j,f])=>star(h.cx+i*s,Y+j*s,s*.38*bump(((t-1100)/620+f)%1),sh));
        const v=(t-1500)/900;if(v>0&&v<1){const p=at(h,v*h.s,0);glow(p[0],p[1],u*.8,.9*sh,"#fff3cf");star(p[0],p[1],u*.42,sh,"#fff")}}}}}};
