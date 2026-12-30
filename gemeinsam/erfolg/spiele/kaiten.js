// Drehsummen: "Einrasten". Von links oben nach rechts unten dreht sich jede Kachel noch einmal ganz herum. Steht sie wieder, blitzt ihre Linie zu jedem Nachbarn auf.
const make=()=>{const u=CS,I=q("svg.kt g.tl").map(e=>{const b=box(e);return{b,e:W(e)}}),L=q("svg.kt .ln").map(e=>({e,...box(e)})),d=(x,y)=>x+y,lo=Math.min(...I.map(o=>d(o.b.cx,o.b.cy))),hi=Math.max(...I.map(o=>d(o.b.cx,o.b.cy))),S=Math.min(1500,500+I.length*30),T=620,at=(x,y)=>150+cl((d(x,y)-lo)/(hi-lo||1))*S;
  I.forEach(o=>o.t=at(o.b.cx,o.b.cy));L.forEach(l=>l.t=at(l.cx+u*.25,l.cy+u*.25)+T*.86);
  return{d:150+S+T+900,f(t){for(const o of I){const v=(t-o.t)/T;mv(o.e,{r:v<=0||v>=1?0:360*io(v),s:1-.14*bump(v)})}
    for(const l of L){const v=(t-l.t)/520,c=K.g;op(l.e,t<150||v>=0?1:cl(1-(t-150)/200));if(v>0&&v<1){glow(l.cx,l.cy,u*.42*out(v*3),(1-v)*.9,c);star(l.cx,l.cy,u*.2*bump(Math.min(1,v*1.5)),1-v,K.h)}}}}};
