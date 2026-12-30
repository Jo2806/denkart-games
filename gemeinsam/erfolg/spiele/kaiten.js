// Drehsummen: "Zahnräder" (Jo, 2026-12-30, 1 of 5 drafts). Alle Kacheln drehen sich gleichzeitig einmal herum, Nachbarn gegenläufig, und rasten ein. Dann blitzen die Linien auf.
const make=()=>{const u=CS,T=1500,I=q("svg.kt g.tl").map(e=>{const b=box(e);return{x:b.cx,y:b.cy,e:W(e)}}),L=q("svg.kt .ln").map(e=>({e,...box(e)})),x0=Math.min(...I.map(o=>o.x)),y0=Math.min(...I.map(o=>o.y));
  I.forEach(o=>o.s=Math.round((o.x-x0)/u)+Math.round((o.y-y0)/(u*(G.hex?.866:1)))&1?-1:1);
  return{d:3000,f(t){const z=t-250-T,v=cl((t-250)/T),k=io(v)*360+(z>=0?5*Math.exp(-z/110)*Math.sin(z/38):0);for(const o of I)mv(o.e,{r:o.s*k,s:1-.24*Math.min(1,bump(v)*2.2)});
    for(const l of L){const w=z/700;op(l.e,v>0&&v<1?0:1);if(w>0&&w<1){glow(l.cx,l.cy,u*.42*out(w*3),(1-w)*.9);star(l.cx,l.cy,u*.2*bump(Math.min(1,w*1.5)),1-w)}}}}};
