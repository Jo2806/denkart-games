// Weiße Fahne (Jo, 2026-12-31, no. 3 of five): the viruses give up, each waves a white flag and trots off to the nearer side, the tint goes,
// the computers smile and hop, and everything comes back
const make=()=>{const{line,ring,rr,back}=E,C=CS,s=box(q("#brd svg")[0]),x0=s.x,x1=s.x+s.w,y0=s.y,var_=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim(),bg=var_("--vsk"),ok=var_("--okn"),gr=var_("--vsl");
  const go=1500,D=1350,joy=go+D*.75,end=joy+1600,v=cells("#brd .vsv").map((o,i)=>{const l=o.cx-x0,r=x1-o.cx;return{...o,i,c:getComputedStyle(o.e.querySelector("path")).stroke,g:W(o.e),dir:l<r?-1:1,way:Math.min(l,r)+C*.55,t:200+((i*37+13)%50)*4.4,h:Math.min(C*.62,o.cy-y0-C*.02)}});
  const pc=cells("#brd .vsp").map(o=>({...o,g:W(o.e)})),th=q("#brd .vsy"),lt=!!q("#brd .vsd circle")[0];
  // Every tinted cell goes with its nearest virus
  const T=cells("#brd .vsd").map(o=>{let b=v[0],m=1e9;for(const k of v){const d=Math.hypot(k.cx-o.cx,k.cy-o.cy);if(d<m){m=d;b=k}}return{...o,v:b,m}}),gone=(t,k,m)=>cl((t-go-k.t*.6-250-m*.8)/350);
  // Leitungen: the grey cables that end at a virus, drawn on when it has left
  const cab=[];if(lt){const e=q("#brd svg path")[0],m=map(e);for(const l of e.getAttribute("d").split("M").slice(1)){const a=l.split("L").map(z=>m(...z.trim().split(/[ ,]+/).map(Number)));for(const[p,r]of[[a[0],a[1]],[a[1],a[0]]])for(const o of v)if(Math.hypot(p[0]-o.cx,p[1]-o.cy)<C*.08){const n=Math.hypot(r[0]-p[0],r[1]-p[1]);cab.push([o,[p,[mix(p[0],r[0],C*.37/n),mix(p[1],r[1],C*.37/n)]]])}}}
  const node=(o,a)=>{dot(o.cx,o.cy,C*.1,a,bg);ring(o.cx,o.cy,C*.1,C*.05,a,gr)};
  // A virus with a sad face; r = turn of its arms
  const sad=(o,X,Y,s,r,m)=>{const x=E.x;x.save();x.translate(X,Y);x.scale(C*s,C*s);x.save();x.rotate(r);x.strokeStyle=x.fillStyle=o.c;x.lineWidth=.055;x.lineCap="round";for(let i=0;i<8;i++){const a=i*Math.PI/4,c=Math.cos(a),d=Math.sin(a);x.beginPath();x.moveTo(c*.2,d*.2);x.lineTo(c*.33,d*.33);x.stroke();x.beginPath();x.arc(c*.345,d*.345,.038,0,PI2);x.fill()}
    x.beginPath();x.arc(0,0,.215,0,PI2);x.fill();x.fillStyle=x.strokeStyle=bg;if(!m)for(const[a,b]of[[-.07,-.05],[.08,.07]]){x.beginPath();x.arc(a,b,.045,0,PI2);x.fill()}x.restore();
    if(m){x.fillStyle=x.strokeStyle=bg;for(const z of[-1,1]){x.beginPath();x.arc(z*.08,-.045,.034,0,PI2);x.fill()}x.lineWidth=.036;x.lineCap="round";x.beginPath();x.arc(0,.15,.075,Math.PI*1.18,Math.PI*1.82);x.stroke()}x.restore()};
  const flag=(o,X,Y,f,t)=>{const x=E.x,d=-o.dir,fx=X+d*C*.27,top=Y-o.h*f,w=C*.44*f,p=t/95+o.i,y=i=>Math.sin(p-i*.75)*C*.04*i/8;line([[fx,Y+C*.12],[fx,top]],C*.05,1,K.l?"#6b5a3a":"#c9b99a");x.save();x.fillStyle="#fff";x.strokeStyle=K.l?"#55585f":"#b9bcc4";x.lineWidth=C*.025;x.beginPath();x.moveTo(fx,top);for(let i=1;i<=8;i++)x.lineTo(fx+d*w*i/8,top+y(i));for(let i=8;i>=0;i--)x.lineTo(fx+d*w*i/8,top+C*.29*f+y(i));x.closePath();x.fill();x.stroke();x.restore()};
  const smile=(o,i,t)=>{const u=t-joy-i*90,f=cl(u/200)*cl((end-t)/250),h=f>0?Math.abs(Math.sin(u/190))*Math.max(0,1-u/1300)*C*.2:0;mv(o.g,{y:-h});if(f<=0)return;const X=o.cx,Y=o.cy-h-C*.075,M=[];glow(X,Y,C*.75,.3*f);rr(X-C*.27,Y-C*.175,C*.54,C*.35,C*.04,f,bg);for(const z of[-1,1])dot(X+z*C*.1,Y-C*.05,C*.034,f,ok);for(let j=0;j<=10;j++){const a=Math.PI*(.12+.076*j);M.push([X+Math.cos(a)*C*.12,Y+C*.005+Math.sin(a)*C*.095])}line(M,C*.045,f,ok)};
  return{d:end+500,f(t){const k=io((t-end)/450),x=E.x;v.forEach(o=>mv(o.g,{a:t<40?1:k,s:k>0&&k<1?.6+.4*back(k):1}));
    T.forEach(o=>{const g=gone(t,o.v,o.m);op(o.e,Math.max(1-g,k));if(lt&&g>0&&k<1)node(o,g*(1-k))});if(th.length){const g=Math.min(...v.map(o=>gone(t,o,0)));th.forEach(e=>op(e,(e._o??=+e.getAttribute("opacity")||1)*Math.max(1-g,k)))}
    if(lt)v.forEach(o=>{const g=gone(t,o,0)*(1-k);if(g>0){cab.forEach(([p,l])=>p===o&&line(l,C*.045,g,gr));node(o,g)}});
    pc.forEach((o,i)=>smile(o,i,t));if(k>0||t<40)return;x.save();x.beginPath();x.rect(x0,y0,s.w,s.h);x.clip();
    for(const o of v){const u=(t-go-o.t*.6)/D,e=cl(u)*(.35+.65*cl(u)),on=t>o.t;if(u>=1)continue;const h=u>0?Math.abs(Math.sin(u*PI2*2.5)):0,X=o.cx+o.dir*o.way*e*1.05,Y=o.cy-h*C*.15,f=on?back(cl((t-o.t-200)/350)):0;if(f>0)flag(o,X,Y,f,t);
      sad(o,X,Y,1-.06*bump((t-o.t)/350),on&&u<=0?Math.sin(t/160)*.08:u>0?o.dir*u*2:0,on);if(on&&u<=0){const z=((t-o.t)/600)%1;dot(X+C*.15,Y+C*(.22*z-.02),C*.035,1-z,"#7fc4ea")}}
    x.restore()}}};
