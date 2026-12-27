// Gleise: "Mit Dampf zur Ankunft". Aus der Lok steigen Dampfwölkchen. Kommt der Zug an, gehen vom Ziel Ringe und kleine Sterne aus.
// Every train steams, and every destination gets its rings when a train arrives there ("Weiche": one after the other)
const loco=()=>q("g.trn>g").map(g=>g.lastElementChild).filter(e=>e&&e.getAttribute("visibility")!=="hidden").map(box);
const steam=()=>{const F=[];let l=0;return{d:4900,f(t){if(t<4100&&t-l>85){l=t;loco().forEach(h=>F.push({X:h.cx,Y:h.cy-4,t,r:3.5+rnd()*2.5,d:rnd()*8-4}))}F.forEach(o=>{const u=(t-o.t)/1000;if(u<1)dot(o.X+o.d*u*1.6,o.Y-24*out(u),o.r*(1+1.5*u),.5*(1-u),K.l?"#8d9099":"#e9e6de")})}}};
const arrive=()=>{const L=q("text.bt").map(e=>({v:e.textContent,c:getComputedStyle(e).fill,...box(e)})),D=Math.min(3900,1500+P.way.length*70),A=allWays(P),Z=A.flatMap((w,i)=>{const s=P.sp[w[w.length-1]],b=s&&L.find(o=>o.v===s.s);return b?[{b,t:(P.mode==="weiche"?D*(i+1)/A.length:D)+250}]:[]});
  return{d:D+2150,f(t){Z.forEach(({b,t:t0})=>{const v=t-t0;if(v<0)return;for(let k=0;k<3;k++){const u=(v-k*300)/1000;if(u>0&&u<1)ring(b.cx,b.cy,mix(CS*.4,CS*1.7,out(u)),2.4*(1-u)+.5,1-u,b.c)}for(let i=0;i<10;i++){const a=i/10*PI2+.3,u=(v-150-i*45)/1000,k=bump(u);star(b.cx+Math.cos(a)*CS*mix(.5,1.35,out(u)),b.cy+Math.sin(a)*CS*mix(.5,1.35,out(u)),8*k,k)}})}}};
const make=both(steam,arrive);
