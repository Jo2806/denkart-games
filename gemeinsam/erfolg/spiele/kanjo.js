// Datenring: "Ein Paket geht um" (draft, 2026-12-31). Ein Lichtpunkt läuft einmal um den Ring, hinter ihm wird die Leitung hell, und jeder Rechner hüpft, wenn er vorbeikommt. Am Ende leuchtet der ganze Ring auf.
const make=()=>{const f=map(E.B.querySelector("svg")),pd=padOf(P),X=(c,p)=>f((G.P[c][0]+pd+p[0])*CS,(G.P[c][1]+pd+p[1])*CS),r=rotOf(st),O=DR.ops(G,P),u=CS,N=6,T=Math.min(3400,1300+G.n*28);
  const R=DR.look(P,G,r).CH.map(h=>{let i0=h.w.findIndex(([c])=>P.num[c]===1);if(i0<0)i0=0;const w=h.w.slice(i0).concat(h.w.slice(0,i0)),Q=[],co=[];
      w.concat([w[0]]).forEach(([c,j,fw],i)=>{const[a,b]=O[c][r[c]][j],s=arc(G.K,a,b);if(P.num[c]&&i<w.length)co.push([c,Q.length+N/2]);const m=i===w.length?N/2:N;for(let k=i?0:N/2;k<=m;k++)Q.push(X(c,s.pt(fw?k/N:1-k/N)))});
      const p=poly(Q,u*.9);return{p,co:co.map(([c,i],z)=>[c,z?p.L[Math.min(i,p.L.length-1)]/p.n:0])}});
  const hit=new Map(R.flatMap(o=>o.co)),I=q("svg.kt g.cm").map(e=>{const b=box(e);let c=-1,d=1e9;for(const k of hit.keys()){const s=arc(G.K,...O[k][r[k]][0]),m=X(k,s.m),l=Math.hypot(m[0]-b.cx,m[1]-b.cy);if(l<d){d=l;c=k}}return{...b,at:hit.get(c),e:W(e)}});
  // The line runs behind the computers
  const under=h=>{const x=E.x;x.save();x.beginPath();x.rect(-99,-99,9999,9999);for(const o of I){x.moveTo(o.cx+o.w/2,o.cy);x.arc(o.cx,o.cy,o.w/2,0,PI2)};x.clip("evenodd");h();x.restore()};
  return{d:T+1300,f(t){const v=cl((t-150)/T),k=v<.5?2*v*v:1-2*(1-v)*(1-v),z=(t-150-T)/900,A=z<0?.55:.55+.45*bump(cl(z*1.2));
    under(()=>{for(const{p}of R){line(p.cut(0,p.n*k),u*(z<0?.05:.05+.07*bump(cl(z))),z<0?A:A*(1-cl(z)),K.w,p.gap);if(t>0&&z<0)comet(p,p.n*k,u*2.2,u*.13,1,K.w)}});
    for(const o of I){const x=(k-o.at)*T*.55,b=k>=o.at?bump(cl((k-o.at)*T/520)):0,e=z>0?bump(cl(z*1.6)):0;mv(o.e,{s:1+.34*b+.22*e});const g=Math.max(b,e*.8);if(g>0)glow(o.cx,o.cy,u*.62,g*.7)}}}};
