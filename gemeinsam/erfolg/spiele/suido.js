// Wasserwerk: "Goldene Ente" (draft, 2027-01-01). Das Wasser läuft noch einmal von der Quelle durch alle Rohre, ein Becken nach dem anderen füllt sich, und aus dem größten taucht eine goldene Badeente auf.
// s: height of the duck, lean: tilt in radians. Its water line is at (X, Y)
const duck=(X,Y,s,lean,a)=>{const x=E.x;if(s<=0)return;x.save();x.globalAlpha=a;x.translate(X,Y);x.rotate(lean);x.scale(s,s);x.lineJoin="round";x.lineWidth=.028;x.strokeStyle="#7a5c17";
  const g=x.createLinearGradient(0,-.95,0,.12);g.addColorStop(0,"#ffe9a8");g.addColorStop(.45,"#eec14d");g.addColorStop(1,"#b98a22");
  // tail, body and head in one line, looking to the right
  x.fillStyle=g;x.beginPath();x.moveTo(-.62,-.42);x.bezierCurveTo(-.5,-.3,-.34,-.3,-.16,-.34);x.bezierCurveTo(-.04,-.37,-.02,-.44,-.06,-.52);x.bezierCurveTo(-.16,-.8,.06,-.98,.26,-.95);x.bezierCurveTo(.5,-.92,.6,-.68,.46,-.48);x.bezierCurveTo(.4,-.38,.5,-.3,.52,-.16);x.bezierCurveTo(.54,.06,.3,.14,0,.14);x.bezierCurveTo(-.36,.14,-.58,-.02,-.62,-.42);x.closePath();x.fill();x.stroke();
  x.fillStyle="#e07b2c";x.strokeStyle="#8a4410";x.beginPath();x.moveTo(.5,-.76);x.quadraticCurveTo(.66,-.78,.78,-.68);x.quadraticCurveTo(.68,-.56,.5,-.6);x.closePath();x.fill();x.stroke();
  x.strokeStyle="#8f6c1c";x.beginPath();x.moveTo(-.34,-.18);x.bezierCurveTo(-.3,.02,.02,.04,.12,-.18);x.bezierCurveTo(0,-.22,-.16,-.24,-.34,-.18);x.stroke();
  x.fillStyle="#1b1c1e";x.beginPath();x.arc(.33,-.74,.052,0,PI2);x.fill();x.fillStyle="#fff";x.beginPath();x.arc(.35,-.76,.019,0,PI2);x.fill();
  x.fillStyle="rgba(255,255,255,.5)";x.beginPath();x.ellipse(.1,-.82,.09,.045,-.6,0,PI2);x.fill();x.restore()};
const make=()=>{const x=E.x,u=CS,f=map(E.B.querySelector("svg")),B0=box(E.B.querySelector("svg")),pd=padOf(P),X=c=>f((G.P[c][0]+pd)*CS,(G.P[c][1]+pd)*CS),{D}=WW.order(P,G),far=Math.max(...D.values()),ms=Math.max(45,Math.min(130,2300/far)),T0=260,at=c=>T0+D.get(c)*ms,T=at([...D].find(([,d])=>d===far)[0])+350,L=WW.look(P,G,rotOf(st)),wa=[E.css("--c-wa"),E.css("--c-wb")];
  const S=q("svg.kt .tl").map(e=>{const c=+e.dataset.c,all=s=>[...e.querySelectorAll(s)];return{c,t:at(c),w:all(".wa,.wf,.ou"),l:all(".wl"),b:all(".bw").map(e=>W(e)),n:all(".ba text,.tt").map(e=>W(e)),p:X(c)}});
  // The largest basin that is not right at the upper edge, so the duck has room
  let big=-1,bv=-1;P.num.forEach((n,c)=>{if(!n)return;const v=L.v[c+"/0"]+(G.P[c][1]>1?1000:0)-Math.abs(G.P[c][0]-G.W/2);if(v>bv){bv=v;big=c}});
  const[dx,dy]=X(big),s=Math.min(B0.w*.34,Math.max(u*1.35,64)),cx=Math.max(B0.x+s*.72,Math.min(B0.x+B0.w-s*.85,dx)),col=wa[P.src.length>1?P.bc[big]:0];
  return{d:T+2700,f(t){const run=t>100;
    for(const o of S){const k=run?cl((t-o.t)/150):1,z=run?cl((t-o.t-60)/320):1;o.w.forEach(e=>op(e,k));o.l.forEach(e=>op(e,cl(z*3-2)));o.b.forEach(e=>mv(e,{sy:Math.max(.01,io(z)),oy:1}));o.n.forEach(e=>mv(e,{s:1+.45*(run?bump(cl((t-o.t-120)/420)):0)}));
      if(run){const g=bump(cl((t-o.t+60)/320));if(g>0)glow(o.p[0],o.p[1],u*.6,g*.5,wa[L.col[o.c+"/0"]||0])}}
    const z=(t-T)/1000;if(z<=0)return;
    // Splash, then the duck comes up and bobs, and dives at the end
    if(z<.7)for(let i=0;i<14;i++){const w=-Math.PI*(.12+.76*i/13),v=u*(1.5+(i*7%5)*.28),k=z/.7;dot(dx+Math.cos(w)*v*k*1.1,dy-u*.1+Math.sin(w)*v*k*1.5+u*2.2*k*k,u*.07*(1-k*.6),1-k,col)}
    const up=z<2.25?Math.min(1.15,back(cl(z/.55))):1-cl((z-2.25)/.35)**2;if(up<=0)return;
    const Y=dy+u*.08+Math.sin(z*5.2)*s*.035,a=cl(z*5);glow(cx,Y-s*.4,s*1.1,.55*up*a);duck(cx,Y+s*(1-Math.min(1,up))*.3,s*up,Math.sin(z*5.2+.8)*.09,a);
    // The water in front of it
    for(let i=0;i<2;i++){x.globalAlpha=(i?.55:.95)*up*a;x.strokeStyle=col;x.lineWidth=s*.05;x.lineCap="round";x.beginPath();for(let j=-10;j<=10;j++){const X=cx+j/10*s*(.72-i*.22),y=Y+s*(.1+i*.11)+Math.sin(j*.95+z*6+i*2)*s*.022;j>-10?x.lineTo(X,y):x.moveTo(X,y)}x.stroke()}x.globalAlpha=1;
    [[-.75,-.75,0],[.8,-1,.4],[.1,-1.25,.75]].forEach(([i,j,q])=>star(cx+i*s*.9,Y+j*s*.9,s*.17*bump((z*.8+q)%1),up*a))}}};
