// Ausparken: "Räuberbande" (Jo, 2027-01-01, own idea): little robbers sneak in, one into every car, and drive all of them out through the exit. The last one comes too late.
const MK=()=>{const x=E.x,sv=E.B.querySelector("svg"),f=map(sv),w=view(P),u=CS,Q=posOf(P,st),B0=box(sv),S=AP.spots(P,w.T,st);
  const I=q("g.cr").map(e=>{const i=+e.dataset.i,v=P.v[i],[cx,cy]=f(...Q[i]),a=v.d*Math.PI*2/w.g.K;return{i,v,cx,cy,a,ux:Math.cos(a),uy:Math.sin(a),h:(v.L/2-.09)*u,gold:!!v.gold,cells:S[i],n:e}});I.forEach(o=>o.e=W(o.n));
  const A=I.find(o=>o.gold)||I[0],O=I.filter(o=>!o.gold&&o!==A),[ec,ed]=w.ex[A.i]||w.ex.find(Boolean),dir=w.dir(ed),C=f((w.x0+w.x1)/2,(w.y0+w.y1)/2);
  // the golden ones are out already and drive on, forwards or backwards
  for(const o of I)if(o.gold){const d=w.dir(w.ex[o.i][1]);o.out=d[0]*o.ux+d[1]*o.uy<0?-1:1}
  // both headlights of a car; o may have moved to X, Y and turned by r (degrees)
  const lamps=(o,k,{X=o.cx,Y=o.cy,r=0,s=1}={})=>{if(k<=0)return;const a=o.a+r*Math.PI/180,c=Math.cos(a),n=Math.sin(a);for(const y of[-.22,.22])glow(X+(c*(o.h-.05*u)-n*y*u)*s,Y+(n*(o.h-.05*u)+c*y*u)*s,u*.42*s,k,"#ffe9ae")};
  return{x,f,w,u,s:Math.max(u,38),B0,I,A,O,ec,ed,dir,C,lamps,exit:f(...w.xy[ec])}};
const gd=(c,a=-.3,b=.3)=>{const g=c.createLinearGradient(0,a,0,b);g.addColorStop(0,K.l?"#f0bd3c":"#ffe9ad");g.addColorStop(1,K.l?"#b37807":"#d99a2e");return g};
// a figure that looks to the right, drawn in units of s
const guest=(X,Y,r,s,dir,h)=>{const c=E.x;if(s<=0)return;c.save();c.translate(X,Y);c.rotate(r);c.scale(dir*s,s);c.lineCap=c.lineJoin="round";h(c);c.restore()};
const ell=(c,X,Y,a,b,r=0)=>{c.beginPath();c.ellipse(X,Y,a,b,r,0,PI2);c.fill()},arc=(a,b,h,k)=>[mix(a[0],b[0],k),mix(a[1],b[1],k)-h*4*k*(1-k)];
const shad=(X,Y,r,a=.3)=>{const c=E.x;c.globalAlpha=a;c.fillStyle="#000";ell(c,X,Y,r,r*.35);c.globalAlpha=1};
// little robber: cap, mask, striped shirt, sack. p: phase of the steps
const thief=(X,Y,s,dir,p,o={})=>{shad(X,Y+s*.36,s*.24);guest(X,Y-Math.abs(Math.sin(p))*s*.07,Math.sin(p)*.06,s,dir,c=>{
  c.strokeStyle=K.l?"#2a2c31":"#0c0d0f";c.lineWidth=.1;const l=Math.sin(p)*.12;c.beginPath();c.moveTo(-.06,.2);c.lineTo(-.06+l,.36);c.moveTo(.07,.2);c.lineTo(.07-l,.36);c.stroke();
  if(!o.nosack){c.fillStyle=gd(c,-.2,.3);c.strokeStyle="#7a5a1c";c.lineWidth=.02;c.beginPath();c.moveTo(-.14,-.1);c.bezierCurveTo(-.5,-.16,-.52,.26,-.26,.26);c.bezierCurveTo(-.1,.26,-.08,.06,-.14,-.1);c.fill();c.stroke()}
  c.save();c.beginPath();c.roundRect(-.16,-.08,.33,.33,.12);c.fillStyle="#f1ede4";c.fill();c.clip();c.fillStyle="#33363d";for(const y of[-.03,.085,.2])c.fillRect(-.2,y,.45,.055);c.restore();
  c.strokeStyle="#f1ede4";c.lineWidth=.075;c.beginPath();c.moveTo(.1,.02);c.lineTo(.2+l*.4,.12);c.moveTo(-.1,.01);c.lineTo(-.17,-.06);c.stroke();
  c.fillStyle="#f0c9a4";ell(c,.03,-.21,.17,.16);c.fillStyle="#17181b";c.beginPath();c.roundRect(-.13,-.27,.335,.105,.05);c.fill();c.fillStyle="#fff";ell(c,.04,-.217,.037,.037);ell(c,.14,-.217,.037,.037);c.fillStyle="#111";ell(c,.05+(o.look||0)*.012,-.217,.017,.017);ell(c,.15+(o.look||0)*.012,-.217,.017,.017);
  c.fillStyle="#33363d";c.beginPath();c.arc(.03,-.27,.17,Math.PI,0);c.closePath();c.fill();c.beginPath();c.roundRect(-.155,-.3,.37,.06,.03);c.fill();ell(c,.03,-.445,.04,.04)})};
// way of every car out through the exit: nearest first, through the places that are free by then. Points in px, every cell one u
function ways(M){const{w,f,ec,dir,u}=M,g=w.g,own={};M.O.forEach(o=>o.cells.forEach(c=>own[c]=o));const bad=new Set(P.pil||[]),left=new Set(M.O),res=[];
  while(left.size){const D={},Z=[];if(!own[ec]){D[ec]=0;Z.push(ec)}for(let i=0;i<Z.length;i++)for(const n of g.nb[Z[i]])if(n>=0&&D[n]===undefined&&!own[n]&&!bad.has(n)){D[n]=D[Z[i]]+1;Z.push(n)}
    let b=null;for(const o of left){const C=o.cells,T=C.length>1?[C[0],C[C.length-1]]:[C[0]];for(const t of T){let d=t===ec?0:1e9,to=-1;if(d)for(const n of g.nb[t])if(n>=0&&D[n]!==undefined&&D[n]+1<d){d=D[n]+1;to=n}const k=d+(t===T[0]?0:.1);if(d<1e9&&(!b||k<b.k))b={o,t,d,to,k}}}
    if(!b){for(const o of left)res.push({o,stuck:1});break}
    const C=b.o.cells.slice();if(C[0]===b.t&&C.length>1)C.reverse();let c=b.to;while(c>=0&&C[C.length-1]!==ec){C.push(c);if(c===ec)break;c=g.nb[c].find(n=>n>=0&&D[n]===D[c]-1);if(c===undefined)break}
    const p=C.map(c=>w.xy[c]),e=w.xy[ec];for(let k=1;k<7;k++)p.push([e[0]+dir[0]*k,e[1]+dir[1]*k]);
    const s=[p[0]];for(let i=1;i<p.length-1;i++){const[a,m,z]=[p[i-1],p[i],p[i+1]];if(Math.abs((m[0]-a[0])*(z[1]-m[1])-(m[1]-a[1])*(z[0]-m[0]))<.01){s.push(m);continue}for(let k=0;k<=6;k++){const t=k/6,A1=[mix(m[0],a[0],.45),mix(m[1],a[1],.45)],B1=[mix(m[0],z[0],.45),mix(m[1],z[1],.45)];s.push([mix(mix(A1[0],m[0],t),mix(m[0],B1[0],t),t),mix(mix(A1[1],m[1],t),mix(m[1],B1[1],t),t)])}}s.push(p[p.length-1]);
    const y=poly(s.map(q=>f(...q))),o=b.o,bs=Math.max(o.v.L-1,.3)*u;res.push({o,y,bs,to:y.n-5.4*u-bs});left.delete(o);o.cells.forEach(c=>delete own[c])}
  return res}
const deg=a=>a*180/Math.PI,wrap=a=>((a+540)%360+360)%360-180;
// the car of way r after d px
function drive(M,r,d,a=1){const o=r.o,A=r.y.at(d),B=r.y.at(d+r.bs),h=deg(Math.atan2(B[1]-A[1],B[0]-A[0]));if(r.h0===undefined){const a=r.y.at(0),b=r.y.at(r.bs);r.h0=o.v.L>1?deg(Math.atan2(b[1]-a[1],b[0]-a[0])):deg(o.a)}
  let R=wrap(h-r.h0);if(o.v.L<2)R*=cl(d/(M.u*.6));const one=o.v.L<2,X=one?A[0]:(A[0]+B[0])/2,Y=one?A[1]:(A[1]+B[1])/2;mv(o.e,{x:X-o.cx,y:Y-o.cy,r:R,a});return[X,Y,R]}
const make=()=>{const M=MK(),{u,s,B0,I,O,dir,lamps}=M,V=ways(M),n=O.length,t0=200,T1=950/Math.max(1,n);
  const H=O.map((o,i)=>{const d=[[o.cx-B0.x,-1,0],[B0.x+B0.w-o.cx,1,0],[o.cy-B0.y,0,-1],[B0.y+B0.h-o.cy,0,1]].sort((a,b)=>a[0]-b[0])[i%5===4?1:0],a=[o.cx+d[1]*(d[0]+u*.1)+d[2]*((i*37%11)/11-.5)*u*2,o.cy+d[2]*(d[0]+u*.1)+d[1]*((i*53%11)/11-.5)*u*2],l=Math.hypot(a[0]-o.cx,a[1]-o.cy);return{o,a,t:t0+(i*7%n)*T1,d:420+l/u*190}});
  const inn=Math.max(...H.map(h=>h.t+h.d))+260,go=V.filter(r=>!r.stuck),tot=go.reduce((z,r)=>z+r.o.v.L+.55,0),v=Math.max(.0075,tot/3100)*u;let arr=inn;go.forEach((r,i)=>{arr=Math.max(arr+(i?(go[i-1].o.v.L/2+r.o.v.L/2+.55)*u/v:0),inn+i*60+r.to/v);r.t=arr-r.to/v});
  const out1=(go.length?arr:inn)+2.2*u/v,late=out1-500,Lr=poly([[B0.x+(dir[0]>.3?0:dir[0]<-.3?B0.w:B0.w*.5),B0.y+(Math.abs(dir[0])>.3?B0.h*.5:dir[1]>0?0:B0.h)],M.C,M.exit,[M.exit[0]+dir[0]*u*1.5,M.exit[1]+dir[1]*u*1.5]]),Ld=2000,end=late+Ld+150;
  return{d:end+600,f(t){const bk=cl((t-end)/450);
    for(const o of I)if(!O.includes(o)){const k=6*u*io((t-inn+500)/1200);mv(o.e,bk?{s:back(bk),a:bk}:{x:o.ux*k*o.out,y:o.uy*k*o.out,a:1-cl((t-inn+80)/300)})}
    for(const h of H){const o=h.o,k=(t-h.t)/h.d;if(k>1&&!bk){const b=bump((k-1)*h.d/260);if(t<inn)mv(o.e,{s:1+.09*b});lamps(o,t<inn?cl((k-1)*h.d/200)*.75:0)}}
    for(const r of go){if(bk){mv(r.o.e,{s:back(bk),a:bk});continue}const d=(t-r.t)*v;if(d<=0){if(t>=inn){mv(r.o.e,{x:Math.sin(t/22+r.o.i)*.6});lamps(r.o,.75)}continue}const a=1-cl((d-r.to-u*.9)/(u*1.3)),[X,Y,R]=drive(M,r,Math.min(d,r.y.n-r.bs),a);lamps(r.o,.8*a,{X,Y,r:R})}
    for(const r of V)if(r.stuck&&t>=inn)mv(r.o.e,{s:bk?back(bk):1,a:bk||1-cl((t-inn)/500)});
    for(const h of H){const k=(t-h.t)/h.d;if(k<=0||k>=1)continue;const j=cl((k-.78)/.22),z=cl(k*6)*(1-.55*j),e=cl(k/.78),m=[mix(h.a[0],h.o.cx,.82),mix(h.a[1],h.o.cy,.82)];let X=mix(h.a[0],m[0],e),Y=mix(h.a[1],m[1],e);if(j)[X,Y]=arc(m,[h.o.cx,h.o.cy],u*.55,j);thief(X,Y-s*.1,s*z,h.o.cx>=h.a[0]-1?1:-1,t/55+h.o.i,{})}
    const k=(t-late)/Ld;if(k>0&&k<1){const g=k<.4?.5*out(k/.4):k<.66?.5:.5+.5*((k-.66)/.34)**1.6,[X,Y]=Lr.at(Lr.n*g),[a]=Lr.at(Lr.n*g+4),st=k>=.4&&k<.66,lk=st?Math.sin((k-.4)*48):0,z=cl(k*10)*cl((1-k)*9);thief(X,Y-s*.1,s*1.25*z,st?(lk>0?1:-1):a>=X-.01?1:-1,st?0:t/48);if(st)text("?",X,Y-s*(1+.05*Math.sin(t/90)),s*.55,cl((k-.42)*20)*cl((.66-k)*20),K.h)}}}};
