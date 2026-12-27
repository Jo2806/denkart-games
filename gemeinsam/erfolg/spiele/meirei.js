// Roboter: "Leuchtende Spur" (Jo, 2026-12-27). Der gelaufene Weg leuchtet vom Start bis zum Ziel auf, dort öffnet sich ein goldener Ring.
// "Zwei Roboter": both ways at the same time, each in the colour of its robot
const make=()=>{const f=map(E.B.querySelector("svg")),k=f(1,0)[0]-f(0,0)[0],c=i=>f(CU*(i%P.w+.5)+3,CU*((i/P.w|0)+.5)+3),u=CU*k,D=1500,
  L=res.tr.map((t,i)=>({p:poly(t.map(c)),c:i?E.css("--m-b"):K.g,h:i?E.css("--m-b"):K.h}));
  return{d:D+1200,f(t){const a=cl((D+1150-t)/600),v=(t-D+100)/900;L.forEach(({p,c,h})=>{const d=p.n*io(t/D);line(p.cut(0,d),u*.34,a*.28,c);line(p.cut(0,d),3,a,h);if(t<D)glow(...p.at(d),u*.5,.9,c);
    if(v>0&&v<1){const[X,Y]=p.at(p.n);ring(X,Y,u*mix(.3,1.1,out(v)),3*(1-v)+.5,1-v,c);ring(X,Y,u*mix(.2,.75,out(v)),2*(1-v)+.5,1-v,c)}})}}};
