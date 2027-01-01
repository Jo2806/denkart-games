// Stausee: a shower of rain falls over the valley, rings spread on every lake, then a golden paper boat sails from lake to lake and leaps over the stones between them
const LK=()=>{const L=[];for(let i=0;i<P.n;i++){if(P.V[i]<=P.z[i])continue;let j=i;while(j+1<P.n&&P.V[j+1]===P.V[i]&&P.V[j+1]>P.z[j+1])j++;L.push({a:i,b:j,v:P.V[i]});i=j}return L};
// Paper boat, x y = middle of its water line, s size, r turn
const ship=(x,y,s,r)=>{const c=E.x;c.save();c.translate(x,y);c.rotate(r);c.scale(s,s);c.lineJoin="round";c.lineWidth=.05;c.strokeStyle=K.l?"#7a5a12":"#fff3cf";
  const P2=(pts,f)=>{c.beginPath();pts.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.fillStyle=f;c.fill();c.stroke()};P2([[-.22,-.06],[0,-.5],[.22,-.06]],"#f2d489");P2([[-.52,-.2],[-.16,-.04],[.16,-.04],[.52,-.2],[.3,.16],[-.3,.16]],"#d9b45c");c.restore()};
const make=()=>{const sv=q("#brd svg")[0]||q("svg")[0],M=map(sv),g=P.g0,u=M(1,0)[0]-M(0,0)[0],X=i=>M(g.ox+i,0)[0],Y=k=>M(0,g.oy+P.h-k)[1],L=LK(),y0=Y(P.h)-u*.4;if(!L.length)return{d:0,f(){}};const bl=getComputedStyle(sv).getPropertyValue("--c-dw").trim(),lake=i=>L.find(l=>i>=l.a&&i<=l.b);
  // Rain: where a drop ends it makes a ring on a lake or a small splash on a stone
  const RN=[...Array(P.n*6)].map((_,j)=>{const x=mix(.1,P.n-.1,rnd()),i=Math.min(P.n-1,Math.floor(x)),l=lake(i);return{x:X(x),y:Y(l?l.v-.2:P.z[i]),t:rnd()*1500,w:!!l}}),FALL=330;
  // The way of the boat: across each lake, then in an arc to the next one
  const T0=1250,S=[],sz=u*.92;let t=T0;const hi=y=>Math.max(M(0,0)[1]+u*.35,y),AT=(l,x)=>[X(x),Y(l.v-.2)];
  L.forEach((l,j)=>{const a=l.a+.5,b=l.b+.5,d=240+260*(l.b-l.a);S.push({t,d,p:k=>AT(l,mix(a,b,io(k))),r:k=>Math.sin(k*9)*.07});t+=d;const n=L[j+1];if(n){const D=440+45*(n.a-l.b),A=AT(l,b),B=AT(n,n.a+.5),top=hi(Math.min(A[1],B[1],Y(Math.max(...P.z.slice(l.b,n.a+1))))-u*.75);S.push({t,d:D,j:B,p:k=>[mix(A[0],B[0],k),(1-k)*(1-k)*A[1]+2*k*(1-k)*(2*top-(A[1]+B[1])/2)+k*k*B[1]],r:k=>mix(-.45,.45,k)});t+=D}});
  const scale=Math.min(1,3300/(t-T0)),end=T0+(t-T0)*scale;
  return{d:end+900,f(t){for(const r of RN){const k=(t-r.t)/FALL;if(k>0&&k<1){const y=mix(y0,r.y,k*k);line([[r.x,y-u*.28],[r.x,y]],u*.045,.75*Math.min(1,k*5),bl)}const q=(t-r.t-FALL)/520;if(q>0&&q<1){if(r.w){const c=E.x;c.save();c.globalAlpha=(1-q)*.8;c.strokeStyle=bl;c.lineWidth=u*.04;c.beginPath();c.ellipse(r.x,r.y,u*(.08+.42*out(q)),u*(.03+.12*out(q)),0,0,PI2);c.stroke();c.restore()}else for(const e of[-1,1])dot(r.x+e*u*.18*q,r.y-u*.22*bump(q),u*.03,(1-q)*.8,bl)}}
    const w=T0+(t-T0)/scale;if(w<T0-260)return;let s=S[0],k=0;for(const o of S)if(w>=o.t){s=o;k=cl((w-o.t)/o.d)}const[x,y]=s.p(k),last=S[S.length-1],fin=cl((t-end)/800),grow=back(cl((w-T0+260)/260)),hop=fin>0?bump(fin)*(y-hi(y-u*.9)):0;
    for(const o of S)if(o.j){const q=(w-o.t-o.d)/420;if(q>0&&q<1)for(const e of[-1,-.5,.5,1])dot(o.j[0]+e*u*.5*q,o.j[1]-u*.55*bump(q)*(1.3-Math.abs(e)*.5),u*.05*(1-q*.5),1-q,bl)}
    glow(x,y-hop,u*1.1*grow,.35);ship(x,y-hop+Math.sin(t/190)*u*.03,sz*Math.max(.01,grow),s.r(k)+(fin>0?fin*PI2:0));if(fin>0)for(let i=0;i<7;i++){const a=i/7*PI2;star(x+Math.cos(a)*u*1.1*out(fin),y-hop+Math.sin(a)*u*1.1*out(fin),u*.14*(1-fin),(1-fin))}}}};
