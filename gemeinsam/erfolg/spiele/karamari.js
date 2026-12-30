// Kabelsalat: "Knoten platzt auf" (Jo, 2026-12-30, no. 4 of 5): everything pulls together into a tangle once more and springs apart, smooth and untangled.
// The cables and rings of the board are hidden meanwhile and drawn on the canvas. Rings that are screwed down stay where they are
const make=o=>{const f=map(E.B.querySelector("svg")),U=CS,pts=now().map(p=>f((p[0]+PAD)*U,(p[1]+PAD)*U)),fx=new Set(P.fix||[]),col=i=>P.col&&P.col[i]?E.css("--vl"):K.g;let z=11;const rn=()=>(z=z*16807%2147483647)/2147483647;
  q("line.kb,circle.rgf,circle.hal,.one").forEach(e=>op(e,0));
  // The tangle: more room for more rings
  const S=U*.95*Math.sqrt(Math.max(1,pts.length/16)),C=pts.map(()=>{const w=rn()*PI2,r=Math.sqrt(rn())*S;return[o.cx+Math.cos(w)*r,o.cy+Math.sin(w)*r]}),T1=800,T2=1250;
  return{d:3000,f(t){const p=pts.map((a,i)=>{if(fx.has(i))return a;if(t<T1){const u=io(t/T1);return[mix(a[0],C[i][0],u),mix(a[1],C[i][1],u)]}
      if(t<T2){const s=(t-T1)/(T2-T1)*U*.05;return[C[i][0]+Math.sin(t/17+i*2)*s,C[i][1]+Math.cos(t/15+i*3)*s]}
      const u=(t-T2)/1000,e=1-Math.exp(-10*u)*Math.cos(11*u);return[mix(C[i][0],a[0],e),mix(C[i][1],a[1],e)]});
    glow(o.cx,o.cy,S*2.3,bump((t-T1+250)/950)*.55);const v=(t-T2)/650;if(v>0&&v<1)ring(o.cx,o.cy,out(v)*Math.max(o.w,o.h)*.5,U*.12,(1-v)*.45);
    P.E.forEach(([a,c],i)=>line([p[a],p[c]],.062*U,1,col(i)));
    p.forEach((a,i)=>{const h=bump((t-T2-150)/600),s=U*(1+.15*h);dot(a[0],a[1],.3*s,.22,K.g);dot(a[0],a[1],.22*s,1,K.g);glow(...a,U*.55,h*.5)})}}};
