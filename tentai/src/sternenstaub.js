// ---- Solved: every galaxy turns gently into stardust ----
// The constellation lines fade into fine grains, and these drift slowly into a small spiral galaxy with two arms (the same turned by 180 degrees, like the rule).
// Calm on purpose (Jo, 2026-12-26): nothing bursts, and no grain is seen outside its own area. A distance map of the area lets a grain fade before it reaches the outline.
// The galaxy lies in an ellipse with the length, width and slant of the area, turns a little, ever slower, and comes to rest.
// Every place is a pure function of the time, so the board can be drawn again at any moment (turned device, result bar). Lengths are in cells.
const DUST=(()=>{const LEN=9,SPIN=.85,Q=10;let on=false,t0=0,A=[],cv=null,raf=0,at=null;
  const ez=x=>x<=0?0:x>=1?1:x*x*x*(x*(6*x-15)+10),spinAt=s=>SPIN*(1-(1-Math.min(1,Math.max(0,s/(LEN-.8))))**2.4);
  // The ellipse with the same spread as the cells of the area
  function disc(C){const n=C.length,cx=C.reduce((a,p)=>a+p[0],0)/n,cy=C.reduce((a,p)=>a+p[1],0)/n;let xx=1/12,yy=1/12,xy=0;
    for(const[x,y]of C){xx+=(x-cx)**2/n;yy+=(y-cy)**2/n;xy+=(x-cx)*(y-cy)/n}
    const h=(xx+yy)/2,d=Math.hypot((xx-yy)/2,xy),w=Math.atan2(2*xy,xx-yy)/2;return{cx,cy,a:1.8*Math.sqrt(h+d),b:Math.max(.44,1.8*Math.sqrt(Math.max(.01,h-d))),c:Math.cos(w),s:Math.sin(w)}}
  // Distance to the outline on a fine grid, 0 outside: far(x,y) reads it
  function field(C,d,E){const x0=Math.min(...C.map(p=>p[0]))-.7,y0=Math.min(...C.map(p=>p[1]))-.7,w=Math.ceil((Math.max(...C.map(p=>p[0]))+.7-x0)*Q)+2,h=Math.ceil((Math.max(...C.map(p=>p[1]))+.7-y0)*Q)+2,
      F=new Float32Array(w*h),x=document.createElement("canvas").getContext("2d"),p=new Path2D(d);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){const X=x0+i/Q,Y=y0+j/Q;if(!x.isPointInPath(p,X*CS,Y*CS,"evenodd"))continue;let m=9;for(const e of E){const q=(e[0]-X)**2+(e[1]-Y)**2;if(q<m)m=q}F[j*w+i]=Math.sqrt(m)}
    return(X,Y)=>{const u=(X-x0)*Q,v=(Y-y0)*Q,i=Math.floor(u),j=Math.floor(v);if(i<0||j<0||i>=w-1||j>=h-1)return 0;const a=u-i,b=v-j,k=j*w+i;return(F[k]*(1-a)+F[k+1]*a)*(1-b)+(F[k+w]*(1-a)+F[k+w+1]*a)*b}}
  const pts=(p,gap)=>{const l=p.getTotalLength(),o=[];for(let s=0;s<l;s+=CS*gap){const a=p.getPointAtLength(s);o.push([a.x/CS,a.y/CS])}return o};
  function build(){const R=Math.random,svg=$("brd").querySelector("svg");
    A=G.S.map((q,i)=>{const C=[];SOL.forEach((x,c)=>{if(x===i)C.push(G.P[c])});const g=disc(C),[line,stars]=svg.querySelector('[data-gx="'+i+'"]').children,E=pts(line,.1),
        path=line.getAttribute("d"),far=field(C,path,E),T=pts(stars.firstChild,.06),n=Math.min(1000,110+C.length*70),L=[];
      const pos=(r,a)=>{const X=r*Math.cos(a)*g.a,Y=r*Math.sin(a)*g.b;return[g.cx+X*g.c-Y*g.s,g.cy+X*g.s+Y*g.c]};
      // Any place in the area: a cell, a little off its centre
      const any=()=>{for(let k=0;k<9;k++){const c=C[Math.floor(R()*C.length)],x=c[0]+R()-.5,y=c[1]+R()-.5;if(far(x,y)>.06)return[x,y]}return C[Math.floor(R()*C.length)]};
      const disk=(x,y)=>{const X=x-g.cx,Y=y-g.cy,u=(X*g.c+Y*g.s)/g.a,v=(-X*g.s+Y*g.c)/g.b;return[Math.hypot(u,v),Math.atan2(v,u)]};
      for(let k=0;k<n;k++){let r,w,ok=false;
        // Place at rest: on one of the two arms and inside the area; where the ellipse leaves the area, loose dust fills the corners instead
        for(let z=0;z<10&&!ok;z++){r=.1+.94*R()**1.1;w=R()<.88?(k%2)*Math.PI-r*4.3+(R()+R()+R()-1.5)*(.34+.16/r):R()*6.283;ok=far(...pos(r,w+SPIN))>.07}
        if(!ok){[r,w]=disk(...any());w-=SPIN}
        // Start: on the thin lines or loose in the area, the nearest of a few, so the ways stay short
        let b=null,bd=1e9;const[X,Y]=pos(r,w);for(let z=0;z<7;z++){const o=T.length&&R()<.62?T[Math.floor(R()*T.length)]:any(),x=o[0]+(R()-.5)*.05,y=o[1]+(R()-.5)*.05,d=Math.hypot(x-X,y-Y);if(d<bd){bd=d;b=[x,y]}}
        const z=R();L.push({x:b[0],y:b[1],r,w,d:R()*.9,l:2.9+R()*1.1,k:R()*6.283,s:z>.985?.036:z>.86?.024:.0155,h:R(),f:.7+R()*1.3})}
      return{i,g,L,far,path:new Path2D(path),cs:CS,at:.15+R()*.45}})}
  function pal(){const m=thGet(),dk=m==="dark";return{dk,
    c:dk?["#f7efd9","#ecd9a0","#d9b866","#c9a254","#9cc0ea","#e3a78e"]:m==="contrast"?["#5b3b00","#7a5200","#a06a00","#000","#0b4fc0","#c03000"]:["#7a5710","#96700f","#b38a2c","#c9a133","#2f6db0","#b8552c"]}}
  const tone=(h,P,own)=>own?h<.3?P.c[0]:own:h<.22?P.c[0]:h<.5?P.c[1]:h<.74?P.c[2]:h<.88?P.c[3]:h<.95?P.c[4]:P.c[5];
  function draw(t){if(!cv||!cv.isConnected)return;const x=cv.getContext("2d"),u=cv._u,F=pal(),pd=padOf(P),cs=getComputedStyle(document.documentElement);x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation="source-over";x.clearRect(0,0,cv.width,cv.height);
    x.setTransform(u,0,0,u,pd*u,pd*u);if(F.dk)x.globalCompositeOperation="lighter";
    const svg=$("brd").querySelector("svg");
    for(const g of A){const q=G.S[g.i],num=P.cnt&&P.cnt[g.i],s=Math.max(0,t-g.at),d=g.g,el=svg.querySelector('[data-gx="'+g.i+'"]');
      // The outline only grows fainter, the thin lines fade while the grains appear on them
      if(el){el.firstChild.style.opacity=1-.55*ez(s/3.5);el.lastChild.style.opacity=1-ez(s/1.7)}
      if(!s)continue;const own=P.col?cs.getPropertyValue("--g"+P.col[g.i]).trim():"",spin=spinAt(s),gl=ez((s-1)/3);
      // A faint light round the star, cut off at the outline. Numbers in stars stay free of grains
      if(F.dk&&gl>0){x.save();x.scale(1/g.cs,1/g.cs);x.clip(g.path,"evenodd");x.scale(g.cs,g.cs);x.transform(d.c*d.a,d.s*d.a,-d.s*d.b,d.c*d.b,d.cx,d.cy);const o=x.createRadialGradient(0,0,0,0,0,.95),c=own||"#d9b866";o.addColorStop(0,c);o.addColorStop(1,c+"00");x.globalAlpha=.22*gl;x.fillStyle=o;x.beginPath();x.arc(0,0,.95,0,7);x.fill();x.restore()}
      for(const p of g.L){const e=ez((s-.5-p.d)/p.l),a=p.w+spin,X=p.r*Math.cos(a)*d.a,Y=p.r*Math.sin(a)*d.b,px=p.x+(d.cx+X*d.c-Y*d.s-p.x)*e,py=p.y+(d.cy+X*d.s+Y*d.c-p.y)*e;
        if(num&&Math.hypot(px-q.x,py-q.y)<.35)continue;const f=g.far(px,py)-p.s;if(f<=0)continue;
        x.globalAlpha=Math.min(1,f/.13)*ez((s-p.d*.6)/1.4)*(.5+.5*e*(1-p.r*.4))*(.84+.16*Math.sin(p.k+s*p.f));x.fillStyle=tone(p.h,F,own);
        if(p.s<.024)x.fillRect(px-p.s,py-p.s,2*p.s,2*p.s);else{x.beginPath();x.arc(px,py,p.s,0,7);x.fill()}}}
    x.globalAlpha=1}
  function run(){cancelAnimationFrame(raf);(function f(){if(!on)return;const t=(performance.now()-t0)/1000;draw(Math.min(t,LEN));if(t<LEN)raf=requestAnimationFrame(f)})()}
  // render() has drawn the board anew: lay the canvas over it again
  function lay(){if(!on)return;const b=$("brd"),pd=padOf(P),k=Math.min(devicePixelRatio||1,2)*Z;cv=document.createElement("canvas");cv.className="dust";const w=(G.W+2*pd)*CS,h=(G.H+2*pd)*CS;cv.width=Math.round(w*k);cv.height=Math.round(h*k);cv._u=CS*k;
    cv.style.cssText="width:"+w+"px;height:"+h+"px;margin:"+(-h/2)+"px 0 0 "+(-w/2)+"px";b.appendChild(cv);draw(at!=null?at:Math.min((performance.now()-t0)/1000,LEN))}
  return{start(){if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;on=true;at=null;build();t0=performance.now();lay();run()},stop(){on=false;cancelAnimationFrame(raf);A=[];cv=null},lay,
    // Stand still at one moment (for pictures)
    show(t){cancelAnimationFrame(raf);at=t;draw(t)}}})();
