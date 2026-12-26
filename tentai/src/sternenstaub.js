// ---- Solved: every galaxy turns into stardust ----
// The outline and the constellation break into grains, the grains swirl round their star and form a small spiral galaxy with two arms
// (the same turned by 180 degrees, like the rule). It lies in an ellipse with the length, width and slant of the area, turns ever slower and comes to rest.
// Every place is a pure function of the time, so the board can be drawn again at any moment (turned device, result bar). Lengths are in cells.
const DUST=(()=>{const LEN=9,M=.7;let on=false,t0=0,A=[],cv=null,raf=0,at=null;
  const ez=x=>x<=0?0:x>=1?1:x*x*(3-2*x),out=x=>1-(1-Math.min(1,Math.max(0,x)))**3;
  // The ellipse with the same spread as the cells of the area
  function disc(C){const n=C.length,cx=C.reduce((a,p)=>a+p[0],0)/n,cy=C.reduce((a,p)=>a+p[1],0)/n;let xx=1/12,yy=1/12,xy=0;
    for(const[x,y]of C){xx+=(x-cx)**2/n;yy+=(y-cy)**2/n;xy+=(x-cx)*(y-cy)/n}
    const h=(xx+yy)/2,d=Math.hypot((xx-yy)/2,xy),w=Math.atan2(2*xy,xx-yy)/2;return{cx,cy,a:1.8*Math.sqrt(h+d),b:Math.max(.44,1.8*Math.sqrt(Math.max(.01,h-d))),c:Math.cos(w),s:Math.sin(w)}}
  function build(){const R=Math.random,svg=$("brd").querySelector("svg"),mx=G.W/2,my=G.H/2,far=Math.hypot(mx,my);
    A=G.S.map((q,i)=>{const C=[];SOL.forEach((x,c)=>{if(x===i)C.push(G.P[c])});const d=disc(C),g=svg.querySelector('[data-gx="'+i+'"]'),src=[];
      // Where the grains come from: along the outline and the thin lines
      if(g)g.querySelectorAll("path").forEach(p=>{const l=p.getTotalLength(),st=CS*.13;for(let s=0;s<l;s+=st){const a=p.getPointAtLength(s);src.push([a.x/CS,a.y/CS])}});
      if(!src.length)src.push([q.x,q.y]);
      const n=Math.min(900,90+C.length*66),L=[];
      for(let k=0;k<n;k++){const o=src[Math.floor(R()*src.length)],x=o[0]+(R()-.5)*.07-d.cx,y=o[1]+(R()-.5)*.07-d.cy,u=(x*d.c+y*d.s)/d.a,v=(-x*d.s+y*d.c)/d.b,
          r=.1+.92*R()**1.15,arm=R()<.86,w=arm?(k%2)*Math.PI-r*4.3+(R()+R()+R()-1.5)*(.34+.16/r):R()*6.283,a=Math.atan2(v,u);
        // The shortest way round, plus one turn in the direction of the spin
        let da=(w-a)%6.283;if(da<0)da+=6.283;const z=R();
        L.push({r0:Math.hypot(u,v),a0:a,r,da:da+(R()<.5?6.283:0),d:R()*.45,l:1.25+R()*.8,k:R()*6.283,n:.06+.22*R(),s:z>.985?.04:z>.86?.026:.0165,h:R(),f:1.5+R()*3})}
      return{i,g:d,L,at:.35+Math.hypot(d.cx-mx,d.cy-my)/far*.95}})}
  function pal(){const m=thGet(),dk=m==="dark";return{dk,
    c:dk?["#f7efd9","#ecd9a0","#d9b866","#c9a254","#9cc0ea","#e3a78e"]:m==="contrast"?["#5b3b00","#7a5200","#a06a00","#000","#0b4fc0","#c03000"]:["#7a5710","#96700f","#b38a2c","#c9a133","#2f6db0","#b8552c"]}}
  const tone=(h,P,own)=>own?h<.3?P.c[0]:own:h<.22?P.c[0]:h<.5?P.c[1]:h<.74?P.c[2]:h<.88?P.c[3]:h<.95?P.c[4]:P.c[5];
  function draw(t){if(!cv||!cv.isConnected)return;const x=cv.getContext("2d"),u=cv._u,F=pal(),pd=padOf(P)+M,cs=getComputedStyle(document.documentElement);x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation="source-over";x.clearRect(0,0,cv.width,cv.height);
    x.setTransform(u,0,0,u,pd*u,pd*u);if(F.dk)x.globalCompositeOperation="lighter";
    const svg=$("brd").querySelector("svg");
    for(const g of A){const q=G.S[g.i],num=P.cnt&&P.cnt[g.i],s=t-g.at,d=g.g,el=svg.querySelector('[data-gx="'+g.i+'"]');
      // The lines go while the grains leave; at rest the outline comes back thin, so the solution stays readable
      if(el){el.style.opacity=s<0?1:Math.max(1-ez(s/.6),.34*ez((s-3.4)/1.6));el.lastChild.style.opacity=s<.6?1:0}
      if(s<0)continue;const own=P.col?cs.getPropertyValue("--g"+P.col[g.i]).trim():"",spin=4.6*out(s/(LEN-1.4)),gl=ez((s-.9)/1.3);
      // A faint light round the star. Numbers in stars stay free of grains
      if(F.dk&&gl>0){x.save();x.transform(d.c*d.a,d.s*d.a,-d.s*d.b,d.c*d.b,d.cx,d.cy);const o=x.createRadialGradient(0,0,0,0,0,.95),c=own||"#d9b866";o.addColorStop(0,c);o.addColorStop(1,c+"00");x.globalAlpha=.24*gl;x.fillStyle=o;x.beginPath();x.arc(0,0,.95,0,7);x.fill();x.restore()}
      for(const p of g.L){const e=ez((s-p.d)/p.l),r=p.r0+(p.r-p.r0)*e,a=p.a0+p.da*e+spin*e,m=Math.sin(Math.PI*e)*p.n,
          X=r*Math.cos(a)*d.a+Math.cos(p.k+s*1.7)*m,Y=r*Math.sin(a)*d.b+Math.sin(p.k+s*1.7)*m,z=p.s*(1+.5*Math.sin(Math.PI*e));
        x.globalAlpha=Math.min(1,s/.25)*(.55+.45*e*(1-p.r*.45))*(.78+.22*Math.sin(p.k+s*p.f));x.fillStyle=tone(p.h,F,own);
        const px=d.cx+X*d.c-Y*d.s,py=d.cy+X*d.s+Y*d.c;if(num&&Math.hypot(px-q.x,py-q.y)<.35)continue;if(z<.026)x.fillRect(px-z,py-z,2*z,2*z);else{x.beginPath();x.arc(px,py,z,0,7);x.fill()}}}
    x.globalAlpha=1}
  function run(){cancelAnimationFrame(raf);(function f(){if(!on)return;const t=(performance.now()-t0)/1000;draw(Math.min(t,LEN));if(t<LEN)raf=requestAnimationFrame(f)})()}
  // render() has drawn the board anew: lay the canvas over it again
  function lay(){if(!on)return;const b=$("brd"),pd=padOf(P)+M,k=Math.min(devicePixelRatio||1,2)*Z;cv=document.createElement("canvas");cv.className="dust";const w=(G.W+2*pd)*CS,h=(G.H+2*pd)*CS;cv.width=Math.round(w*k);cv.height=Math.round(h*k);cv._u=CS*k;
    cv.style.cssText="width:"+w+"px;height:"+h+"px;margin:"+(-h/2)+"px 0 0 "+(-w/2)+"px";b.appendChild(cv);at!=null?draw(at):draw(Math.min((performance.now()-t0)/1000,LEN))}
  return{start(){if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;on=true;at=null;t0=performance.now();build();lay();run()},stop(){on=false;cancelAnimationFrame(raf);A=[];cv=null},lay,
    // Stand still at one moment (for pictures)
    show(t){cancelAnimationFrame(raf);at=t;draw(t)}}})();
