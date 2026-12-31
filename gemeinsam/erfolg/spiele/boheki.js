// Gesäubert: the firewalls light up one after another, the threads draw back into the viruses, which burst; then a light runs through the network
// from computer to computer, and everything comes back
const make=()=>{const w=cells("#brd .vsw").map(o=>({...o,g:W(o.e)})).sort((a,b)=>a.cx+a.cy-b.cx-b.cy),v=cells("#brd .vsv").map(o=>({...o,g:W(o.e)})),pc=cells("#brd .vsp").map(o=>({...o,g:W(o.e)})),th=q("#brd .vsy"),R=CS*.5;
  const far=o=>Math.min(...v.map(k=>Math.hypot(k.cx-o.cx,k.cy-o.cy))),D=cells("#brd .vsd").map(o=>({...o,r:far(o)})),mx=Math.max(1,...D.map(o=>o.r));
  // One line per way of the network; the path of the board starts a new one at every M
  const N=[],e=q("#brd .vsn")[0];if(e){const m=map(e);for(const l of e.getAttribute("d").split("M").slice(1))N.push(poly(l.split("L").map(a=>m(...a.trim().split(/[ ,]+/).map(Number))).reverse()))}
  const cA=v.map(o=>E.rgb(getComputedStyle(o.e.querySelector("path")).stroke)),sp=v.map(()=>[...Array(9).keys()].map(i=>[i*PI2/9+rnd()*.5,.7+rnd()*.7])),t1=300+w.length*110,t2=t1+750,t3=t2+350,end=t3+1500;
  return{d:end+700,f(t){const back1=io((t-end)/500);
    w.forEach((o,i)=>{const u=(t-150-i*110)/420,s=bump(u);mv(o.g,{s:1+.22*s});glow(o.cx,o.cy,R*1.9,s*.8)});
    const u=io((t-t1)/750);th.forEach(e=>op(e,(e._o??=+e.getAttribute("opacity")||1)*Math.max(1-u,back1)));D.forEach(o=>op(o.e,Math.max(cl((1-u)*mx*1.15-o.r+R)/1,back1)));
    v.forEach((o,i)=>{const k=cl((t-t2+140)/420),z=k<=0?1+.12*bump((t-t1)/750):k<.35?1+.35*k/.35:Math.max(0,1.35*(1-(k-.35)/.4));mv(o.g,{s:back1>0?Math.max(.01,out(back1)):Math.max(.01,z),a:back1>0?back1:z>0?1:0});
      const b=(t-t2)/650;if(b>0&&b<1)sp[i].forEach(([a,l])=>dot(o.cx+Math.cos(a)*R*2.3*l*out(b),o.cy+Math.sin(a)*R*2.3*l*out(b),R*.13*(1-b),1-b,"rgb("+cA[i]+")"))});
    const g=(t-t3)/1000;N.forEach(p=>{if(g>0&&g<1.25)comet(p,p.n*io(g),R*3,R*.18,cl((1.25-g)*4),K.h)});
    pc.forEach((o,i)=>{const b=bump((t-t3-(N.length?i?850:0:i*120))/520);mv(o.g,{s:1+.25*b});glow(o.cx,o.cy,R*2,b*.6)})}}};
