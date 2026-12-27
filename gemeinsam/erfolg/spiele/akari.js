// Lampen: "Das Licht geht an". Alles wird kurz dunkel, dann geht eine Lampe nach der anderen an und erhellt ihre Bahnen.
// Beams follow the rays of the game: walls, short light, hexagons and boards without an edge are right by themselves
const lam=()=>{const f=map(q("svg.ak>g")[0]),c=i=>f(...G.P[i]),V=G.v||AK.view(P,G),key=(x,y)=>(+x).toFixed(3)+" "+(+y).toFixed(3),I=new Map(G.P.map((p,i)=>[key(...p),i])),M=G.P.map(()=>[]);
  q("svg.ak>g>g[transform]").forEach(g=>{const m=/^translate\(([-\d.]+) ([-\d.]+)\)$/.exec(g.getAttribute("transform")),i=m&&I.get(key(m[1],m[2]));if(i!=null)M[i].push(g)});
  // Every beam in pieces: over the edge it goes on at the other side
  const beam=(i,Z)=>{const O=[[c(i)]];let a=G.P[i];Z.forEach(z=>{const b=G.P[z],p=O[O.length-1];let dx=b[0]-a[0],dy=b[1]-a[1];if(Math.hypot(dx,dy)>1.5){const X=Math.abs(dx)>1.5?-Math.sign(dx):0,Y=Math.abs(dy)>1.5?-Math.sign(dy):0;p.push(f(a[0]+X*.5,a[1]+Y*.5));O.push([f(b[0]-X*.5,b[1]-Y*.5)])}O[O.length-1].push(f(...b));a=b});return O.map(o=>poly(o))};
  return{M,V,L:SOL.flatMap((v,i)=>isLamp(v)&&!V.wall.has(i)?[{i,p:c(i),Z:V.rays[i].filter(z=>z.length)}]:[]).map(l=>({...l,D:l.Z.map(z=>beam(l.i,z))}))}};
const make=()=>{const Z=lam(),L=by(Z.L,l=>l.p[0]+l.p[1]*1.3),S=Math.min(190,1700/L.length),T=G.P.map(()=>1e9);L.forEach((l,k)=>{l.t=350+k*S;T[l.i]=l.t;l.Z.forEach(d=>d.forEach((z,j)=>T[z]=Math.min(T[z],l.t+(j+1)*45)))});const e=350+L.length*S+500;
  return{d:e+700,f(t){Z.M.forEach((g,i)=>{if(Z.V.wall.has(i))return;const on=t<350?1-.85*io(t/300):.15+.85*io((t-T[i])/200);g.forEach(o=>op(o,on))});
    L.forEach(l=>{const u=(t-l.t)/420,a=u<=0?0:mix(.34,0,cl((t-e)/650));if(a)l.D.forEach(D=>{let d=out(u)*D.reduce((s,p)=>s+p.n,0);D.forEach(p=>{if(d>0)line(p.cut(0,d),CS*(G.hex?.62:.72),a*.55);d-=p.n})});glow(l.p[0],l.p[1],CS*.95,bump(u*.7)*.9)})}}};
