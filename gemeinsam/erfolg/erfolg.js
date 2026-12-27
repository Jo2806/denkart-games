// ---- Success animation (Jo, 2026-12-27): from gemeinsam/erfolg/, put in by einbauen.py. Do not change it here ----
// cheer(done) takes the place of fireworks(done): the animation of the game starts alone, and while it is still running the fireworks join in (Jo).
// It draws on a canvas above the solved board and moves its parts; afterwards everything is as it was. All lengths are CSS px of the board.
const EA=(()=>{
let B,cv,x,DPR=2,raf=0,mvd=new Map(),wr=[],seq=0;const PAD=16,PI2=Math.PI*2;
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,io=u=>{u=cl(u);return u*u*(3-2*u)},out=u=>1-(1-cl(u))**3,bump=u=>u<=0||u>=1?0:Math.sin(Math.PI*u),fade=(t,d,a=200,b=400)=>cl(Math.min(t/a,(d-t)/b)),mix=(a,b,u)=>a+(b-a)*u;
const back=u=>{u=cl(u);const c=1.7;return 1+(c+1)*(u-1)**3+c*(u-1)**2},rnd=(s=>()=>(s=s*16807%2147483647)/2147483647)(4711);
const q=s=>[...B.querySelectorAll(s)];
function box(e){const b=B.getBoundingClientRect(),r=e.getBoundingClientRect(),k=B.offsetWidth/b.width||1,o={x:(r.left-b.left)*k,y:(r.top-b.top)*k,w:r.width*k,h:r.height*k};o.cx=o.x+o.w/2;o.cy=o.y+o.h/2;return o}
let rgbC={};function rgb(c){if(rgbC[c])return rgbC[c];const d=document.createElement("canvas").getContext("2d",{willReadFrequently:true});d.fillStyle=c;d.fillRect(0,0,1,1);return rgbC[c]=[...d.getImageData(0,0,1,1).data].slice(0,3).join()}
const css=v=>getComputedStyle(B).getPropertyValue(v).trim(),light=()=>{const c=rgb(css("--bg")||"#111").split(",");return +c[0]+ +c[1]+ +c[2]>380};
const K={};function cols(){rgbC={};K.g=css("--gold")||"#c9b17a";const l=light(),g=rgb(K.g).split(",").map(Number);K.h="rgb("+g.map(v=>Math.round(l?v*.8:mix(v,255,.55))).join()+")";K.w=l?"#fff":"rgb("+g.map(v=>Math.round(mix(v,255,.82))).join()+")";K.l=l;K.bg=css("--bg")||"#1b1c1e"}
// --- drawing
function glow(X,Y,r,a=1,c=K.g){if(a<=0||r<=0)return;const g=x.createRadialGradient(X,Y,0,X,Y,r),s=rgb(c);g.addColorStop(0,`rgba(${s},${.85*a})`);g.addColorStop(.35,`rgba(${s},${.32*a})`);g.addColorStop(1,`rgba(${s},0)`);x.fillStyle=g;x.beginPath();x.arc(X,Y,r,0,PI2);x.fill()}
function dot(X,Y,r,a=1,c=K.h){if(a<=0||r<=0)return;x.globalAlpha=cl(a);x.fillStyle=c;x.beginPath();x.arc(X,Y,r,0,PI2);x.fill();x.globalAlpha=1}
function ring(X,Y,r,w,a=1,c=K.g,f=0,t=PI2){if(a<=0||r<=0)return;x.globalAlpha=cl(a);x.strokeStyle=c;x.lineWidth=w;x.lineCap="round";x.beginPath();x.arc(X,Y,r,f,t);x.stroke();x.globalAlpha=1}
function star(X,Y,r,a=1,c=K.h,rot=0){if(a<=0||r<=0)return;x.save();x.translate(X,Y);x.rotate(rot);x.globalAlpha=cl(a);x.fillStyle=c;x.beginPath();x.moveTo(0,-r);for(const[a,b]of[[r,0],[0,r],[-r,0],[0,-r]])x.bezierCurveTo(0,0,0,0,a,b);x.fill();x.restore();dot(X,Y,r*.16,a,c)}
function line(P,w,a=1,c=K.g,gap=1e9){if(a<=0||P.length<2)return;x.globalAlpha=cl(a);x.strokeStyle=c;x.lineWidth=w;x.lineCap=x.lineJoin="round";x.beginPath();P.forEach((p,i)=>i&&Math.hypot(p[0]-P[i-1][0],p[1]-P[i-1][1])<gap?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.stroke();x.globalAlpha=1}
function rr(X,Y,w,h,r,a,c=K.g,st){if(a<=0)return;x.globalAlpha=cl(a);x.beginPath();x.roundRect(X,Y,w,h,r);if(st){x.strokeStyle=c;x.lineWidth=st;x.stroke()}else{x.fillStyle=c;x.fill()}x.globalAlpha=1}
function text(s,X,Y,px,a=1,c=K.g,w=700){if(a<=0)return;x.globalAlpha=cl(a);x.fillStyle=c;x.font=w+" "+px+"px Geist,sans-serif";x.textAlign="center";x.textBaseline="alphabetic";const m=x.measureText(s);x.fillText(s,X,Y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);x.globalAlpha=1}
// a band of light that crosses the shapes in `clip` (function that adds paths)
function sheen(u,b,a=.5,wd=.22,c="#fff"){const L=b.w+b.h,p=mix(-wd,1+wd,u)*L,g=x.createLinearGradient(b.x,b.y,b.x+L/2,b.y+L/2),s=rgb(c),at=v=>cl(v/L);
  g.addColorStop(at(p-wd*L),`rgba(${s},0)`);g.addColorStop(at(p),`rgba(${s},${a})`);g.addColorStop(at(p+wd*L),`rgba(${s},0)`);x.fillStyle=g}
// --- polyline with length. gap: longer steps are jumps, they count no length and are not drawn (boards without an edge)
function poly(P,gap=1e9){const L=[0];for(let i=1;i<P.length;i++){const l=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);L.push(L[i-1]+(l<gap?l:0))}const n=L[L.length-1];
  const at=d=>{d=cl(d,0,n);let i=1;while(i<L.length-1&&L[i]<d)i++;const u=(d-L[i-1])/(L[i]-L[i-1]||1);return[mix(P[i-1][0],P[i][0],u),mix(P[i-1][1],P[i][1],u)]};
  const cut=(a,b)=>{a=cl(a,0,n);b=cl(b,0,n);if(b<=a)return[];const r=[at(a)];L.forEach((l,i)=>{if(l>a&&l<b)r.push(P[i])});r.push(at(b));return r};return{P,L,n,at,cut,gap}}
function comet(p,d,tail,w,a=1,c=K.h){for(let i=0;i<8;i++)line(p.cut(d-tail*(1-i/8),d-tail*(1-(i+1)/8)),w*(.35+.65*i/8),a*(i+1)/9,c,p.gap);if(d>=0&&d<=p.n){const[X,Y]=p.at(d);glow(X,Y,w*3.2,a*.8);dot(X,Y,w*.75,a,c)}}
const ptsOf=(e,st=6)=>{const n=e.getTotalLength(),m=e.getScreenCTM(),b=B.getBoundingClientRect(),k=B.offsetWidth/b.width||1,s=Math.hypot(m.a,m.b)*k,N=Math.max(2,Math.ceil(n*s/st)),r=[];for(let i=0;i<=N;i++){const p=e.getPointAtLength(n*i/N);r.push([(p.x*m.a+p.y*m.c+m.e-b.left)*k,(p.x*m.b+p.y*m.d+m.f-b.top)*k])}return r};
// from the coordinates inside an SVG element to those of the board
function map(e){const m=e.getScreenCTM(),b=B.getBoundingClientRect(),k=B.offsetWidth/b.width||1;return(X,Y)=>[(X*m.a+Y*m.c+m.e-b.left)*k,(X*m.b+Y*m.d+m.f-b.top)*k]}
// --- moving parts of the board. SVG parts get a group of their own around them, so their own transform stays
function W(...els){const a=els[0];if(!(a instanceof SVGElement)||a.ownerSVGElement==null)return a;const g=document.createElementNS("http://www.w3.org/2000/svg","g");a.parentNode.insertBefore(g,a);els.forEach(e=>g.append(e));g._b=g.getBBox();wr.push(g);return g}
function mv(e,o){if(!mvd.has(e))mvd.set(e,1);const{x:X=0,y:Y=0,s=1,sx=s,sy=s,r=0,a}=o;
  if(e._b){const b=e._b,k=e._k||(e._k=(m=>Math.hypot(m.a,m.b)*(B.offsetWidth/B.getBoundingClientRect().width||1))(e.parentNode.getScreenCTM())),cx=b.x+b.width*(o.ox??.5),cy=b.y+b.height*(o.oy??.5);
    e.setAttribute("transform",`translate(${X/k+cx} ${Y/k+cy}) rotate(${r}) scale(${sx||.001} ${sy||.001}) translate(${-cx} ${-cy})`)}
  else{e.style.transformOrigin=(o.ox??.5)*100+"% "+(o.oy??.5)*100+"%";e.style.transform=`translate(${X}px,${Y}px) rotate(${r}deg) scale(${sx},${sy})`;e.style.zIndex=s>1.01||Y<-1?3:""}
  if(a!==undefined)e.style.opacity=a}
function op(e,a){if(!mvd.has(e))mvd.set(e,2);e.style.opacity=a}
function clean(){cancelAnimationFrame(raf);raf=0;for(const[e,m]of mvd){if(m===2);else if(e._b)e.removeAttribute("transform");else{e.style.transform=e.style.transformOrigin=e.style.zIndex=""}e.style.opacity=""}mvd.clear();wr.forEach(g=>{if(g.parentNode){while(g.firstChild)g.parentNode.insertBefore(g.firstChild,g);g.remove()}});wr=[];cv&&cv.remove();cv=null}
// The game may draw its board again while the animation runs (a hint that fades, a turned device, a bar that comes): then the parts are taken anew and it goes on where it was.
// own: the animation itself has the board drawn again (Netzwerk) and looks after its parts; prev: the animation before the board changed
function run(make,el,here){clean();B=el;const my=++seq,t0=performance.now();let A,w,h,no=0;
const old=()=>Math.abs(B.offsetWidth-w)+Math.abs(B.offsetHeight-h)>1||!A.own&&(wr.some(g=>!g.isConnected)||[...mvd.keys()].some(e=>!e.isConnected));
const set=()=>{clean();if(getComputedStyle(B).position==="static")B.style.position="relative";cols();w=B.offsetWidth;h=B.offsetHeight;
  cv=document.createElement("canvas");DPR=Math.min(3,devicePixelRatio||1);cv.width=(w+2*PAD)*DPR;cv.height=(h+2*PAD)*DPR;cv.setAttribute("aria-hidden","true");cv.style.cssText=`position:absolute;left:${-PAD}px;top:${-PAD}px;width:${w+2*PAD}px;height:${h+2*PAD}px;max-width:none;pointer-events:none;z-index:6;margin:0`;x=cv.getContext("2d");
  A=make({w,h,cx:w/2,cy:h/2,prev:A});B.append(cv)};
  set();
  (function f(now){if(my!==seq)return;const t=Math.max(0,now-t0);if(t>=A.d||!cv||!B.isConnected||!here()){clean();return}
    try{if(old()&&no++<20)set();else if(!cv.isConnected)B.append(cv)}catch(e){clean();return}x.setTransform(DPR,0,0,DPR,PAD*DPR,PAD*DPR);x.clearRect(-PAD,-PAD,w+2*PAD,h+2*PAD);try{A.f(t)}catch(e){clean();return}
    raf=requestAnimationFrame(f)})(t0);return A.d}
return{run,stop(){seq++;clean()},cl,io,out,bump,fade,mix,back,rnd,q,box,css,rgb,K,glow,dot,ring,star,line,rr,text,sheen,poly,comet,ptsOf,map,W,mv,op,PI2,get x(){return x},get B(){return B}}})();
// ---- What this game shows: gemeinsam/erfolg/spiele/<game>.js ----
const WIN=(E=>{const{cl,io,out,bump,fade,mix,back,rnd,q,box,K,glow,dot,ring,star,line,rr,text,sheen,poly,comet,ptsOf,map,W,mv,op,PI2}=E,WH="#fff";
const cells=s=>q(s).map(e=>({e,...box(e)})),by=(L,f)=>[...L].sort((a,b)=>f(a)-f(b));
// A wave: every part hops once, w(part) from 0 to 1 says when. both: two animations at the same time
const wave=(I,w,o)=>{const D=o.span||1200,L=o.len||520;return{d:D+L+(o.rest||250),f(t){for(const i of I){const u=(t-w(i)*D)/L;o.f(i,cl(u),u)}}}};
const both=(...M)=>s=>{const L=M.map(m=>m(s));return{d:Math.max(...L.map(a=>a.d)),f(t){L.forEach(a=>t<a.d&&a.f(t))}}};
/*__SPIEL__*/
return{make,root:typeof root==="function"?root:()=>$("brd"),here:typeof here==="function"?here:null}})(EA);
// Fireworks after 60 % of the animation, never before 1.1 s. mid: called when the animation ends (Wordle)
function cheer(done,mid){const my=WIN.here?0:gid,here=WIN.here?WIN.here():()=>gid===my&&!$("app").hidden,go=()=>{if(here())fireworks(done)};let d=0;
  if(!matchMedia("(prefers-reduced-motion: reduce)").matches)try{d=EA.run(WIN.make,WIN.root(),here)}catch(e){EA.stop()}
  if(!d){go();mid&&mid();return}setTimeout(go,Math.max(1100,d*.6));if(mid)setTimeout(()=>here()&&mid(),d)}
// ---- End of the success animation ----
