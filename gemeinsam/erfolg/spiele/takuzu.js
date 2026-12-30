// Ausgeglichen: in every row the ones move to the left and the zeros to the right, a line shows that both are equal, then all go home.
// The rows are found with a tolerance: bar and ring have different boxes, so their centres differ by a pixel on some screens.
const make=()=>{const D=cells("#brd .bnc").map(o=>({...o,one:!o.e.querySelector("circle"),g:W(o.e)})).sort((a,b)=>a.cy-b.cy),L=[];
  D.forEach(o=>{if(o.one)o.cx+=.0675*CS;const l=L[L.length-1];if(l&&o.cy-l[l.length-1].cy<CS*.25)l.push(o);else L.push([o])});
  const N=L.length,cw=CS,gap=N>1?L[1][0].cy-L[0][0].cy:cw,H=gap<cw*.95?gap*.36:gap/2;
  L.forEach((l,r)=>{l.sort((a,b)=>a.cx-b.cx);const A=[...l.filter(o=>o.one),...l.filter(o=>!o.one)],n=l.filter(o=>o.one).length;l.y=l.reduce((s,o)=>s+o.cy,0)/l.length;A.forEach((o,i)=>o.to=l[i].cx-o.cx);l.t=r*(700/N);l.x=l[0].cx+(n-.5)*cw});
  return{d:3500,f(t){L.forEach(l=>{const a=io((t-l.t)/650),b=io((t-2150-l.t)/650),k=a-b,p=bump((t-l.t)/650)+bump((t-2150-l.t)/650),s=bump((t-1450-l.t*.4)/520);
      l.forEach(o=>{mv(o.g,{x:o.to*k,y:(o.one?-1:1)*cw*.2*p*(Math.abs(o.to)>1?1:0),s:1+.15*s});if(o.one)glow(o.cx+o.to*k,o.cy,cw*.55,s*.6)})});
    const u=io((t-1350)/450),e=cl((2350-t)/300);if(u>0&&e>0)L.forEach((l,r)=>{if((r+1)/N<=u+.001)line([[l.x,l.y-H],[l.x,l.y+H]],2.6,e,K.h)})}}};
