// Ausparken: "Ehrenrunde" (2027-01-01, first version): the golden car leaves, drives once round the car park with a trail of light, and the other cars flash and hop as it passes.
const make=o=>{const sv=E.B.querySelector("svg"),f=map(sv),w=view(P),U=CS,g=q("g.cr.au")[0],gi=+g.dataset.i,e0=posOf(P,st)[gi],d0=w.dir(P.v[gi].d),A=f(...e0),m=.32;let C;
  // The lap: round the board just outside the wall, clockwise, from the exit back to it
  if(P.hex){const r=P.W-1+.98;C=[0,1,2,3,4,5].map(k=>[Math.cos(k*Math.PI/3)*r,Math.sin(k*Math.PI/3)*r])}else C=[[w.x0-m,w.y0-m],[w.x1+m,w.y0-m],[w.x1+m,w.y1+m],[w.x0-m,w.y1+m]];
  const L=[];C.forEach((a,i)=>{const b=C[(i+1)%C.length],n=24;for(let k=0;k<n;k++)L.push([mix(a[0],b[0],k/n),mix(a[1],b[1],k/n)])});let s=0,bd=1e9;L.forEach((a,i)=>{const z=Math.hypot(a[0]-e0[0],a[1]-e0[1]);if(z<bd){bd=z;s=i}});
  const R=L.slice(s).concat(L.slice(0,s+1)).map(a=>f(...a));R[0]=A;R[R.length-1]=A;
  const p=poly(R),D=1500+Math.min(1500,p.n*1.1),I=q("g.cr").filter(e=>e!==g).map(e=>{const b=box(e);let at=0,z=1e9;for(let i=0;i<=60;i++){const a=p.at(p.n*i/60),k=Math.hypot(a[0]-b.cx,a[1]-b.cy);if(k<z){z=k;at=i/60}}return{...b,at,v:P.v[+e.dataset.i],e:W(e)}}),G=W(g),a0=P.v[gi].d*360/w.g.K;
  return{d:D+650,f(t){const u=cl(t/D),k=u<.5?2*u*u:1-2*(1-u)*(1-u),d=p.n*k,a=p.at(d),b=p.at(Math.min(p.n,d+U*.3)),c=p.at(Math.max(0,d-U*.3));let r=Math.atan2(b[1]-c[1],b[0]-c[0])*180/Math.PI-a0;r=((r+540)%360)-180;
      // It turns out of the exit at the start and back into its place at the end
      const z=Math.min(cl(d/(U*.9)),cl((p.n-d)/(U*.9)));mv(G,{x:a[0]-A[0],y:a[1]-A[1],r:r*z,s:mix(1,P.hex?.72:.66,z)});
      if(u<1)comet(p,d-U*.35,U*3,U*.16,.8*z,K.g);
      for(const i of I){const h=bump((k-i.at)*D*.55/420);if(h>0){mv(i.e,{s:1+.1*h});const q=w.dir(i.v.d),l=(i.v.L/2-.15)*U;glow(i.cx+q[0]*l,i.cy+q[1]*l,U*.55,h*.8,"#ffe9ae")}else mv(i.e,{s:1})}
      const y=(t-D)/600;if(y>0)glow(A[0],A[1],U*1.5,bump(y)*.7)}}};
