// Brücken: "Licht über die Brücken". Von einer Insel aus läuft ein Licht über alle Brücken. Jede Insel hüpft kurz, wenn es ankommt.
// Ringwelt: a bridge over the edge is drawn as two halves; the light leaves at one edge and comes in again at the other one.
const isl=()=>{const I=q("g.is").map(e=>{const b=e.getBBox(),f=map(e.parentNode),[x,y]=f(b.x,b.y),[X,Y]=f(b.x+b.width,b.y+b.height);return{e,x,y,w:X-x,h:Y-y,cx:(x+X)/2,cy:(y+Y)/2}}),U=[],F=[];
  const at=p=>I.findIndex(i=>Math.abs(i.cx-p[0])<i.w*.45&&Math.abs(i.cy-p[1])<i.h*.45),add=(a,b,p,gap)=>{const o=U.find(u=>u.a===a&&u.b===b&&!u.gap===!gap);if(o)o.L.push(p);else U.push({a,b,L:[p],gap})};
  q("line.bl").forEach(e=>{const l=ptsOf(e,1e4),p=[l[0],l[l.length-1]],a=at(p[0]),b=at(p[1]);if(a>=0&&b>=0)add(a,b,p);else if(a>=0||b>=0)F.push(a>=0?{a,p}:{a:b,p:p.reverse()})});
  while(F.length){const f=F.shift(),k=[0,1].find(z=>Math.abs(f.p[0][z]-f.p[1][z])<1),j=F.findIndex(g=>Math.abs(g.p[0][k]-f.p[0][k])<1&&Math.abs(g.p[1][k]-f.p[1][k])<1);if(j<0)continue;const g=F.splice(j,1)[0],p=[...f.p,g.p[1],g.p[0]];add(f.a,g.a,p,Math.hypot(p[1][0]-p[2][0],p[1][1]-p[2][1])-1)}
  // The light runs in the middle of the bridge, also where it does not start at the centre of a large island
  U.forEach(u=>{u.m=u.L[0].map((_,j)=>[0,1].map(z=>u.L.reduce((s,p)=>s+p[j][z],0)/u.L.length));u.n=poly(u.m,u.gap).n});
  // Boards with two nets (Zwei Netze, Etagen): the light starts in each of them at the same time
  const T=I.map(()=>1e9),v=.42,ed=[];for(let s=0;s>=0;s=T.indexOf(1e9)){T[s]=0;for(let k=0,on=1;on&&k<I.length;k++){on=0;U.forEach(({a,b,n})=>{const d=n/v;if(T[a]+d<T[b]){T[b]=T[a]+d;on=1}if(T[b]+d<T[a]){T[a]=T[b]+d;on=1}})}}
  U.forEach(({a,b,m,gap})=>{const r=T[a]>T[b];ed.push({p:poly(r?[...m].reverse():m,gap),t:T[r?b:a],v})});I.forEach((i,k)=>i.t=T[k]);return{I,ed,U,T,F}};
const make=()=>{const{I,ed}=isl(),m=Math.max(...I.map(i=>i.t)),k=m>2000?2000/m:1;I.forEach(i=>{i.g=W(i.e);i.m=Math.min(i.w,i.h)});
  return{d:m*k+750,f(t){ed.forEach(e=>{const d=(t/k-e.t)*e.v;if(d>0&&d<e.p.n+40)comet(e.p,d,40,4.5,cl((e.p.n+40-d)/40),"#fff")});I.forEach(i=>{const u=(t-i.t*k)/480,b=bump(u);mv(i.g,{s:1+.2*b});const g=i.m*mix(0,.45,out(u));rr(i.x-g,i.y-g,i.w+2*g,i.h+2*g,i.m/2+g,b*.9,K.g,2)})}}};
