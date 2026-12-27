// Netzwerk: "Daten und Lächeln" (Jo, 2026-12-27: drafts 1 and 3 in one). Vom Server laufen Lichtpunkte durch alle Leitungen. Kommen sie an einem Computer an, lacht sein Bildschirm.
// The way of the data is the game's own: from every server along the cables, through the air between two antennas, over the edge to the other side
const net=()=>{const g=G,k=g.K,f=map(E.B.querySelector("svg")),pd=padOf(P),X=(x,y)=>f((x+pd)*CS,(y+pd)*CS),A=[...Array(k)].map((_,d)=>[Math.cos(d*PI2/k),Math.sin(d*PI2/k)]),{T}=NW.light(P,g,rotOf(st)),W0=new Set(P.walls||[]),ra=new Map((P.radio||[]).flatMap(([a,b])=>[[a,b],[b,a]]));
  const mid=(c,d)=>X(g.P[c][0]+A[d][0]*.5,g.P[c][1]+A[d][1]*.5),node=(c,j)=>{const D=A.filter((_,d)=>T[c][j]>>d&1),s=[0,1].map(z=>D.reduce((a,o)=>a+o[z],0)*.146);return T[c].length>1?X(g.P[c][0]+s[0],g.P[c][1]+s[1]):X(...g.P[c])};
  const t=T.map(l=>l.map(()=>-1)),ed=[],Q=P.srv.map(c=>[c,0]);Q.forEach(([c])=>t[c][0]=0);
  while(Q.length){const[c,j]=Q.shift(),go=(o,i,e)=>{if(t[o][i]>=0)return;t[o][i]=t[c][j]+1;Q.push([o,i]);if(e)ed.push({t:t[c][j],a:poly([node(c,j),e[0]]),b:poly([e[1],node(o,i)])})};if(ra.has(c))go(ra.get(c),0);
    for(let d=0;d<k;d++)if(T[c][j]>>d&1){const o=g.nb[c][d],b=(d+k/2)%k;if(o<0||W0.has(g.ce[c][d]))continue;const i=T[o].findIndex(m=>m>>b&1);if(i>=0)go(o,i,[mid(c,d),mid(o,b)])}}
  const at=p=>g.P.reduce((a,_,i)=>{const o=X(...g.P[i]),d=Math.hypot(o[0]-p[0],o[1]-p[1]);return d<a[0]?[d,i]:a},[1e9,0])[1],
    parts=()=>q("g.q").map(e=>{const b=box(e);return{e,...b,i:at([b.cx,b.cy])}}).filter(o=>!P.srv.includes(o.i)).map(o=>({...o,g:W(o.e)})),
    // The colour of a face is that of its net
    fc=comps(P).map(c=>{const p=X(...g.P[c]);return{i:c,x:p[0],y:p[1]-CS*.09}});return{t,ed,parts,fc,m:Math.max(...t.flat()),S:P.srv.map(c=>X(...g.P[c]))}};
// From then on the board itself shows the faces (glad), so they stay
const face=(p,a,z,bl)=>{const w=CS*.64,h=CS*.44,x=E.x,e=K.l?"#fff":"#1b1c1e",k=back(a);x.save();x.translate(p.x,p.y);x.scale(z,z*cl(k,.01,1.1));rr(-w/2,-h/2,w,h,CS*.06,1,p.c);x.fillStyle=e;for(const s of[-1,1]){x.beginPath();x.ellipse(s*w*.17,-h*.14,CS*.035,CS*.045*bl,0,0,PI2);x.fill()}ring(0,0,w*.2,CS*.045,1,e,.25*Math.PI,.75*Math.PI);x.restore()};
// "Verbindung anzeigen" off: the board is still grey. The light then turns on the cables on its way (litTo), so the current runs only once
const make=s=>{const N=net(),D=Math.min(170,2100/N.m),t0=s.prev?s.prev.t0:litTo<Infinity?450:0,d=t0+N.m*D+2100;let pc=N.parts();const color=()=>N.fc.forEach(p=>{const o=pc.find(o=>o.i===p.i);if(o)p.c=getComputedStyle(o.e).color});color();
  const again=()=>{const c=E.x.canvas;render();E.B.append(c);pc=N.parts();color()},step=k=>{if(litTo===Infinity||k<=litTo)return;litTo=k>=N.m?Infinity:k;again()};
  return{d,t0,own:true,f(T){const t=T-t0;if(pc.some(p=>!p.g.isConnected)){pc=N.parts();color()}if(t>=0)step(Math.floor(t/D));if(!glad&&t>N.m*D+1400){glad=K.l?"#fff":"#1b1c1e";again()}N.S.forEach(s=>glow(...s,CS*.9,fade(t,900,150,600)*.8));
  N.ed.forEach(e=>{const u=t/D-e.t;if(u>0&&u<2){const A=e.a.n,B=e.b.n,L=A+B,v=cl(u-.9)*L,w=cl(u)*L,a=cl(2-u);line(e.a.cut(v,w),K.l?7:5,a,K.l?K.h:"#fff");line(e.b.cut(v-A,w-A),K.l?7:5,a,K.l?K.h:"#fff");if(u<1)glow(...(w<A?e.a.at(w):e.b.at(w-A)),13,.8)}});
  const hop=i=>bump((t-N.t[i][0]*D)/520);pc.forEach(p=>{const b=hop(p.i);mv(p.g,{s:1+.24*b});glow(p.cx,p.cy,CS*.75,b*.75)});
  N.fc.forEach((p,j)=>{const a=cl((t-N.t[p.i][0]*D)/220);if(a>0)face(p,a,1+.24*hop(p.i),Math.abs(t-N.m*D-1000-j*20%200)<70?.25:1)})}}};
