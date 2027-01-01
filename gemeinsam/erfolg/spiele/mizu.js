// Umfüllen: the glasses clink together twice, golden drops leap out, then every one comes back to its place and a light runs along the rims
const make=()=>{const M=map(q("#brd svg")[0]),J=q("#brd .jg").map(e=>{const k=GG.J[+e.dataset.j],g=W(e),[x,y]=M(k.x,k.top),[x1,y1]=M(k.x+k.w,k.b);g._b={x:k.x,y:k.top,width:k.w,height:k.b-k.top};return{g,x,y,w:x1-x,h:y1-y}}),rows=[];if(J.length<2)return{d:0,f(){}};
  for(const j of J){const r=rows.find(r=>Math.abs(r[0].y+r[0].h-j.y-j.h)<40);r?r.push(j):rows.push([j])}
  // Partners: neighbours in a row, a single one left over goes with the pair beside it
  const P=[];for(const r of rows){r.sort((a,b)=>a.x-b.x);for(let i=0;i+1<r.length;i+=2)P.push({L:r.length-i===3?[r[i],r[i+1],r[i+2]]:[r[i],r[i+1]]});if(r.length===1)P.push({L:[r[0]]})}
  for(const[i,p]of P.entries()){p.x=p.L.reduce((a,j)=>a+j.x+j.w/2,0)/p.L.length;p.y=Math.min(...p.L.map(j=>j.y))+14;p.t=i*130;p.m=Math.min(...p.L.map(j=>j.h));p.s=[...Array(16)].map(()=>({a:-Math.PI*(.12+.76*rnd()),v:90+120*rnd(),r:2+2.4*rnd(),c:rnd()<.35}))}
  const D=2900,hit=[520,1180];return{d:D,f(t){for(const p of P){const u=t-p.t,n=p.L.length,near=Math.max(bump(cl(u/1040)),bump(cl((u-660)/1040)));
      p.L.forEach((j,i)=>{const d=n>1?i-(n-1)/2:0,go=out(cl(u/360))*(1-io(cl((u-1750)/560))),r=n>1?(n>2?7:11)*Math.sign(d)*near*go:0,gap=p.x-(j.x+j.w/2)+d*(j.w+14)+p.m*Math.sin(r*Math.PI/180);mv(j.g,{x:gap*go*(.55+.45*near),y:-go*14-near*10,r:-r,oy:1})});
      hit.forEach((h,q)=>{const k=(u-h)/900;if(k<=0||k>=1)return;glow(p.x,p.y,46*(1-k)+10,(1-k)*.9);star(p.x,p.y,24*(1-k),1-k,K.h,k*1.2);
        p.s.forEach((s,i)=>{if(i%2!==q)return;const z=k*.9,X=p.x+Math.cos(s.a)*s.v*z,Y=p.y+Math.sin(s.a)*s.v*z+210*z*z;dot(X,Y,s.r*(1-k*.5),1-k,s.c?WH:K.g)})})}
    const w=(t-2150)/620;if(w>0&&w<1)for(const j of J){const X=j.x+j.w/2,a=bump(cl((w*1.5-X/E.B.offsetWidth*.5)));star(X,j.y+10,15*a,a)}}}};
