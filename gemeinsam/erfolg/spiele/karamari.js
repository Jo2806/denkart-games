// Kabelsalat: light runs from the ring at the bottom through all cables, and every ring it reaches hops and glows
const make=()=>{const f=map(E.B.querySelector("svg")),pts=now().map(p=>f((p[0]+PAD)*CS,(p[1]+PAD)*CS)),n=pts.length,t=Array(n).fill(-1),ed=[];
  // Parts without a connection start by themselves
  for(;;){let s=-1;pts.forEach((p,i)=>{if(t[i]<0&&(s<0||p[1]>pts[s][1]))s=i});if(s<0)break;t[s]=0;const Q=[s];while(Q.length){const a=Q.shift();P.E.forEach(e=>{const b=e[0]===a?e[1]:e[1]===a?e[0]:-1;if(b>=0&&t[b]<0){t[b]=t[a]+1;Q.push(b)}})}}
  P.E.forEach(([a,b])=>{if(t[a]>t[b])[a,b]=[b,a];ed.push({t:t[a],p:poly([pts[a],pts[b]]),v:P.col?P.col[ed.length]:0})});
  const m=Math.max(...t),D=Math.min(260,1900/(m+1)),R=q("circle.rgf").map(e=>{const b=box(e);let i=0,d=1e9;pts.forEach((p,j)=>{const w=Math.hypot(p[0]-b.cx,p[1]-b.cy);if(w<d){d=w;i=j}});return{g:W(e),i}});
  const end=(m+1)*D;return{d:end+1100,f(T){
    ed.forEach(e=>{const u=T/D-e.t;if(u<=0||u>=2.4)return;const L=e.p.n,w=cl(u)*L,a=cl(2.4-u);line(e.p.cut(cl(u-.8)*L,w),K.l?6:4.5,a,K.l?K.h:WH);if(u<1)glow(...e.p.at(w),12,.8)});
    const all=bump((T-end)/700);R.forEach(({g,i})=>{const h=Math.max(bump((T-t[i]*D)/480),all*.8);mv(g,{s:1+.45*h});glow(...pts[i],CS*.7,h*.75)})}}};
