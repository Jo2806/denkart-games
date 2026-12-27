// Netzwerk: "Daten unterwegs". Vom Server laufen Lichtpunkte durch alle Leitungen. Jeder Computer blinkt auf, sobald sie ankommen.
// The way of the data is the game's own: from every server along the cables, through the air between two antennas, over the edge to the other side
const net=()=>{const g=G,k=g.K,f=map(E.B.querySelector("svg")),pd=padOf(P),X=(x,y)=>f((x+pd)*CS,(y+pd)*CS),A=[...Array(k)].map((_,d)=>[Math.cos(d*PI2/k),Math.sin(d*PI2/k)]),{T}=NW.light(P,g,rotOf(st)),W0=new Set(P.walls||[]),ra=radioOf(P);
  const mid=(c,d)=>X(g.P[c][0]+A[d][0]*.5,g.P[c][1]+A[d][1]*.5),node=(c,j)=>{const D=A.filter((_,d)=>T[c][j]>>d&1),s=[0,1].map(z=>D.reduce((a,o)=>a+o[z],0)*.146);return T[c].length>1?X(g.P[c][0]+s[0],g.P[c][1]+s[1]):X(...g.P[c])};
  const t=T.map(l=>l.map(()=>-1)),ed=[],Q=P.srv.map(c=>[c,0]);Q.forEach(([c])=>t[c][0]=0);
  while(Q.length){const[c,j]=Q.shift(),go=(o,i,e)=>{if(t[o][i]>=0)return;t[o][i]=t[c][j]+1;Q.push([o,i]);if(e)ed.push({t:t[c][j],a:poly([node(c,j),e[0]]),b:poly([e[1],node(o,i)])})};if(ra.has(c))go(ra.get(c),0);
    for(let d=0;d<k;d++)if(T[c][j]>>d&1){const o=g.nb[c][d],b=(d+k/2)%k;if(o<0||W0.has(g.ce[c][d]))continue;const i=T[o].findIndex(m=>m>>b&1);if(i>=0)go(o,i,[mid(c,d),mid(o,b)])}}
  const at=p=>g.P.reduce((a,_,i)=>{const o=X(...g.P[i]),d=Math.hypot(o[0]-p[0],o[1]-p[1]);return d<a[0]?[d,i]:a},[1e9,0])[1],pc=q("g.q").map(e=>{const b=box(e);return{e,...b,i:at([b.cx,b.cy])}}).filter(o=>!P.srv.includes(o.i));return{t,ed,pc,m:Math.max(...t.flat()),S:P.srv.map(c=>X(...g.P[c]))}};
const make=()=>{const N=net(),D=Math.min(170,2100/N.m);N.pc.forEach(p=>p.g=W(p.e));return{d:(N.m+1)*D+700,f(t){N.S.forEach(s=>glow(...s,CS*.9,fade(t,900,150,600)*.8));
  N.ed.forEach(e=>{const u=t/D-e.t;if(u>0&&u<2){const A=e.a.n,B=e.b.n,L=A+B,v=cl(u-.9)*L,w=cl(u)*L,a=cl(2-u);line(e.a.cut(v,w),K.l?7:5,a,K.l?K.h:"#fff");line(e.b.cut(v-A,w-A),K.l?7:5,a,K.l?K.h:"#fff");if(u<1)glow(...(w<A?e.a.at(w):e.b.at(w-A)),13,.8)}});
  N.pc.forEach(p=>{const b=bump((t-N.t[p.i][0]*D)/520);mv(p.g,{s:1+.24*b});glow(p.cx,p.cy,CS*.75,b*.75)})}}};
