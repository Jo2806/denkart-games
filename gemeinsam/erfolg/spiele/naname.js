// Alles in Schräglage (Jo, 2026-12-31): the board tips to the right and to the left, strokes slide and numbers roll along, then everything clicks home
const make=()=>{const M=map(q("svg.nn>g")[0]),o0=M(0,0),u=Math.hypot(M(1,0)[0]-o0[0],M(1,0)[1]-o0[1]),svg=q("svg.nn")[0],hash=i=>{const v=Math.sin(i*127.1+3.7)*43758.5453;return v-Math.floor(v)},
  I=[...q("#brd .nnc").map((e,i)=>({e,z:hash(i)})),...q("#brd .nnn").map((e,i)=>({e,n:1,z:hash(i+200)}))].map(o=>({...o,...box(o.e),g:W(o.e)})),
  xs=I.map(o=>o.cx),ys=I.map(o=>o.cy),x0=Math.min(...xs)-u*.3,x1=Math.max(...xs)+u*.3,y0=Math.min(...ys),y1=Math.max(...ys),w=x1-x0,h=y1-y0||1,A=11,
  bounce=v=>{v=cl(v);const n=7.5625,d=2.75;return v<1/d?n*v*v:v<2/d?n*(v-=1.5/d)*v+.75:v<2.5/d?n*(v-=2.25/d)*v+.9375:n*(v-=2.625/d)*v+.984375};
  return{d:4500,f(t){const tip=io((t-150)/650)-2*io((t-1550)/700)+out((t-2950)/420)-.22*bump((t-3250)/420);mv(svg,{r:A*tip,s:1-.13*io(t/500)*(1-io((t-3050)/450))});
    for(const o of I){const l=(o.cy-y0)/h*90+o.z*170,a=bounce((t-420-l)/760),b=bounce((t-1850-l)/950),c=back((t-3080-l*1.2)/480),s=a-2*b+c,k=Math.abs(s),e=s>0?x1:x0,dx=(e-(e-o.cx)*.4-o.cx)*cl(k,0,1.1),y=(y1-o.cy)*.2*cl(k)*(.4+.6*o.z);
      mv(o.g,{x:dx,y,r:o.n?dx/(u*.24)*57.3:s*(18+70*o.z)*(o.z<.5?1:-1)});
      const v=(t-3480-l*1.2)/480;if(o.n&&v>0&&v<1)ring(o.cx,o.cy,u*(.24+.34*out(v)),u*.04,1-v,E.css("--okn"))}
    const v=(t-3650)/750;if(v>0&&v<1)I.forEach((o,i)=>{if(!o.n&&i%3===0)star(o.cx,o.cy,u*.3*bump(cl(v*1.6-.6*o.z)),.95)})}}};
