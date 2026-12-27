// Zahlenweg: "Goldband". Ein breites, weiches Goldband legt sich Stück für Stück über den Weg und verblasst.
// Two ways: both at the same time, each in its own colour. Without an edge the band goes on at the other side
const pth=()=>{const g=geo(P),f=map(E.B.querySelector("svg")),c=(i,x=0,y=0)=>f((g.X(i)+x)*U,(g.Y(i)+y)*U),w=c(0,1)[0]-c(0)[0],cut=Math.min(cutOf(P),P.sv.length),V=q(".mr.v")[0];
  const way=(l,col)=>{const O=[];l.forEach((k,j)=>{const i=P.sv[k];if(j&&P.mode==="randlos"){const a=P.sv[l[j-1]],dx=g.X(i)-g.X(a),dy=g.Y(i)-g.Y(a);if(Math.hypot(dx,dy)>1.5){const X=Math.abs(dx)>1.5?-Math.sign(dx):0,Y=Math.abs(dy)>1.5?-Math.sign(dy):0;O.push(c(a,X*.8,Y*.8),c(i,-X*.8,-Y*.8))}}O.push(c(i))});if(P.loop)O.push(O[0]);return{p:poly(O,P.mode==="randlos"?w*1.5:1e9),col}};
  const n=[...P.sv.keys()],L=[way(n.slice(0,cut),K.g)];if(cut<n.length)L.push(way(n.slice(cut),V?getComputedStyle(V).stroke:K.g));return{L,w}};
const make=()=>{const{L,w}=pth();return{d:3100,f(t){const a=cl((3100-t)/800);L.forEach(({p,col})=>{const d=p.n*io(t/2000),c=p.cut(0,d);line(c,w*.6,a*.3,col,p.gap);line(c,w*.27,a*.2,col===K.g?K.h:col,p.gap);if(t<2050)glow(...p.at(d),w*.7,.9,col)})}}};
