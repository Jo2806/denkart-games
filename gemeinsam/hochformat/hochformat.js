<script>
// ---- Portrait only (Jo, 2026-12-25): from gemeinsam/hochformat/, put in by einbauen.py. Do not change it here ----
// A phone always shows the portrait layout. iOS can't lock the orientation of a web app, so when the phone lies on its side, body is turned
// back: it stays where it was on the device, like in an app with a fixed orientation. Tablets and computers keep their landscape layout.
// The style sheet is rewritten once, at the start: it holds both cases, so the very first picture after a turn is already right and the page
// is never drawn in landscape (Jo, 2026-12-26). iOS turns the window with an animation; meanwhile the page is blank and then fades in (veil).
// The scripts of the page notice nothing: sizes, touch points and rectangles are converted here.
// A page without viewport-fit=cover (the start page) gets a strip on both sides when the installed app on the iPhone is turned, and its footer slid up
// (Jo, 2026-12-30). So while turned it asks for the whole screen (cover) and keeps the place and height it has upright: --hf-off is the strip of the
// clock, --hf-len the height of the page. Pages with cover (the games) stay in place without that
(()=>{const W=window,D=document,R=D.documentElement,phone=Math.min(screen.width,screen.height)<600&&(navigator.maxTouchPoints>0||"ontouchstart"in W);if(!phone)return;
const own=(o,k)=>Object.getOwnPropertyDescriptor(o,k),dw=own(W,"innerWidth"),dh=own(W,"innerHeight");if(!dw||!dw.get||!dh||!dh.get)return;
const iw=()=>dw.get.call(W),ih=()=>dh.get.call(W);
// Turned = at least 560px wide. The width decides, not the orientation: a keyboard makes an upright window wider than high
const UP="(max-width:559.98px)",LY="screen and (min-width:560px)";// screen: paper is wide too, and the Creator prints
let rot=0,vw=0,vh=0,off=0,len=0;// rot: 90 = top of the phone on the left, -90 = on the right. vw, vh: the real window. off, len: see above
const lx=(x,y)=>rot>0?vh-y:y,ly=(x,y)=>rot>0?x-off:vw-off-x;// window to page
const angle=()=>{let a=W.orientation;if(typeof a!=="number")a=screen.orientation?screen.orientation.angle:0;return a===270?-90:a};
// A media query that asks for a size gets a second half with width and height exchanged
const flip=q=>q.replace(/\((min|max)-(width|height):/g,(_,k,s)=>"("+k+"-"+(s==="width"?"height":"width")+":").replace(/\((min|max)-aspect-ratio:\s*(\d+)\/(\d+)\)/g,(_,k,a,b)=>"("+(k==="min"?"max":"min")+"-aspect-ratio:"+b+"/"+a+")")
  .replace(/\(orientation:\s*(\w+)\)/g,(_,o)=>o==="portrait"?"(min-width:0)":"(max-width:0)");
const css=t=>t.replace(/@media([^{]+)\{/g,(m,q)=>/width:|height:|ratio:|orientation:/.test(q)?"@media "+q.split(",").map(c=>UP+" and "+c.trim()+","+LY+" and "+flip(c.trim())).join(",")+"{":m)
  .replace(/([\s(,:])(\d*\.?\d+)([sdl]?v[wh])\b/g,(_,p,n,u)=>p+"calc("+n+"*var(--u-"+u+"))")
  .replace(/env\(safe-area-inset-(top|bottom),\s*0px\)/g,"var(--u-$1)").replace(/touch-action:(none|pan-y)/g,(m,v)=>m+";--own:"+v);
const U=["","s","d","l"],uv=f=>U.map(k=>"--u-"+k+"vw:"+f(k,"w")+";--u-"+k+"vh:"+f(k,"h")+";").join("");
for(const e of D.querySelectorAll("style"))e.textContent=":root{"+uv((k,s)=>"1"+k+"v"+s)+"--u-top:env(safe-area-inset-top,0px);--u-bottom:env(safe-area-inset-bottom,0px)}html,body{--own:no}"+
  "@media "+LY+"{:root{"+uv((k,s)=>s==="w"?"1dvh":"calc(var(--hf-len)/100)")+"--hf-off:0px;--hf-len:100vw;--u-top:env(safe-area-inset-left,0px);--u-bottom:min(34px,env(safe-area-inset-right,0px))}:root[data-turned=\"-90\"]{--u-top:env(safe-area-inset-right,0px);--u-bottom:min(34px,env(safe-area-inset-left,0px))}body{overflow:hidden auto}"+
  ":root[data-low]{--u-top:0px;--u-bottom:var(--hf-pb,min(34px,env(safe-area-inset-right,0px)));--hf-off:max(env(safe-area-inset-left,0px),var(--hf-sg,0px));--hf-len:min(var(--hf-ph,100vw),calc(100vw - var(--hf-off)))}:root[data-low][data-turned=\"-90\"]{--hf-off:max(env(safe-area-inset-right,0px),var(--hf-sg,0px))}"+
  "html{scroll-margin:var(--hf-off) 0 0 var(--hf-len)}}"+css(e.textContent)+
  "@media "+LY+"{html{overflow:hidden!important}body{position:absolute!important;left:0;top:0;margin:0!important;width:100dvh!important;height:var(--hf-len)!important;transform:translate(var(--hf-off),100dvh) rotate(-90deg)!important;transform-origin:0 0!important}html[data-turned=\"-90\"] body{transform:translateX(calc(100vw - var(--hf-off))) rotate(90deg)!important}*{touch-action:none!important}}"+
  "@media screen{html[data-veil] body{opacity:0!important;transition:none!important}html[data-unveil] body{transition:opacity .16s ease-out!important}}";
// Upright, such a page remembers its place; low = the page begins below the clock (no safe area at the top)
const vp=D.querySelector('meta[name="viewport"]'),v0=vp?vp.content:"",app=navigator.standalone===true&&!!vp&&!/viewport-fit/.test(v0),px=v=>parseFloat(v)||0;
function place(){if(!app)return;const p=D.createElement("div");p.style.cssText="position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)";R.append(p);
  const c=getComputedStyle(p),t=px(c.paddingTop),b=px(c.paddingBottom),g=screen.height-ih();p.remove();if(t)return R.removeAttribute("data-low");R.setAttribute("data-low","");
  // Only the full height: a keyboard makes the window lower
  if(g<130&&g>=0){const m=[ih(),b,g<=25?g:0];known(m);try{localStorage.setItem("dk-hf",JSON.stringify(m))}catch(e){}}}
// Kept in dk-hf for a page that is opened while the phone already lies on its side
function known(m){["ph","pb","sg"].forEach((k,i)=>R.style.setProperty("--hf-"+k,m[i]+"px"))}
function turn(){const w=iw(),h=ih(),r=w>=560?angle()===-90?-90:90:0,t=r!==rot;rot=r;
  if(t){if(r)R.setAttribute("data-turned",r);else R.removeAttribute("data-turned");
    if(app)vp.content=v0+(r&&R.hasAttribute("data-low")?",viewport-fit=cover":"")}
  let o=0,l=w;if(r){const c=getComputedStyle(R);o=px(c.scrollMarginTop);l=px(c.scrollMarginLeft)||w}
  const c=t||w!==vw||h!==vh||o!==off||l!==len;vw=w;vh=h;off=o;len=l;if(!r)place();return t?2:c?1:0}
if(app){R.setAttribute("data-low","");try{const m=JSON.parse(localStorage.getItem("dk-hf"));if(Array.isArray(m)&&m.length===3&&m.every(Number.isFinite)&&m[0]>=screen.height/2)known(m)}catch(e){}}
// Blank while iOS turns the window, so nobody sees the page swing or jump
let vt=0;function veil(){clearTimeout(vt);R.removeAttribute("data-unveil");R.setAttribute("data-veil","");
  vt=setTimeout(()=>{R.setAttribute("data-unveil","");R.removeAttribute("data-veil");vt=setTimeout(()=>R.removeAttribute("data-unveil"),220)},420)}
// What the page reads
Object.defineProperty(W,"innerWidth",{configurable:true,get:()=>rot?vh:iw(),set:dw.set});
Object.defineProperty(W,"innerHeight",{configurable:true,get:()=>rot?len:ih(),set:dh.set});
for(const C of[W.MouseEvent,W.PointerEvent,W.Touch]){if(!C)continue;const p=C.prototype,x=own(p,"clientX"),y=own(p,"clientY");if(!x||!y||!x.get)continue;
  Object.defineProperty(p,"clientX",{...x,get(){const a=x.get.call(this);return rot?lx(a,y.get.call(this)):a}});
  Object.defineProperty(p,"clientY",{...y,get(){const b=y.get.call(this);return rot?ly(x.get.call(this),b):b}})}
const box=q=>rot&&(q.width||q.height)?new DOMRect(rot>0?vh-q.bottom:q.top,rot>0?q.left-off:vw-off-q.right,q.height,q.width):q,gr=Element.prototype.getBoundingClientRect,rr=Range.prototype.getBoundingClientRect;
Element.prototype.getBoundingClientRect=function(){return box(gr.call(this))};Range.prototype.getBoundingClientRect=function(){return box(rr.call(this))};
for(const k of["elementFromPoint","elementsFromPoint"]){const ep=D[k];D[k]=function(x,y){return rot?ep.call(D,rot>0?y+off:vw-off-y,rot>0?vh-x:x):ep.call(D,x,y)}}
// Swiping while turned: browsers disagree about the direction in turned boxes, so it is done here for every list and row. What handles
// the finger itself (touch-action none or pan-y in the style sheet, here --own) keeps it
let sw=null,an=0;
const own2=e=>getComputedStyle(e).getPropertyValue("--own").trim();
function find(e,d){const o=own2(e);if(o==="none"||(o==="pan-y"&&sw.p==="scrollLeft"))return null;
  const x=sw.p==="scrollLeft";for(;e&&e!==R;e=e.parentElement){const c=getComputedStyle(e),m=x?e.scrollWidth-e.clientWidth:e.scrollHeight-e.clientHeight;
    if(m>1&&/auto|scroll/.test(x?c.overflowX:c.overflowY)&&(d<0?e[sw.p]>0:e[sw.p]<m-1))return e}return null}
addEventListener("touchstart",e=>{cancelAnimationFrame(an);if(sw&&sw.e)sw.e.style.scrollSnapType="";sw=null;if(!rot||e.touches.length>1||!e.target.closest)return;const t=e.touches[0];
  sw={t:e.target,x:t.clientX,y:t.clientY,l:0,w:performance.now(),v:0,p:"",e:null}},{capture:true,passive:true});
addEventListener("touchmove",e=>{if(!sw||!rot)return;if(e.defaultPrevented||e.touches.length>1){if(!sw.e)sw=null;return}const t=e.touches[0],dx=sw.x-t.clientX,dy=sw.y-t.clientY;
  if(!sw.p){if(Math.hypot(dx,dy)<8)return;const x=Math.abs(dx)>Math.abs(dy);sw.p=x?"scrollLeft":"scrollTop";sw.e=find(sw.t,x?dx:dy);if(!sw.e){sw=null;return}
    sw.l=x?t.clientX:t.clientY;sw.t.dispatchEvent(new PointerEvent("pointercancel",{bubbles:true,pointerId:1,isPrimary:true,pointerType:"touch"}));return}
  const c=sw.p==="scrollLeft"?t.clientX:t.clientY,d=sw.l-c,n=performance.now();sw.e.style.scrollSnapType="none";sw.e[sw.p]+=d;sw.v=.6*sw.v+.4*d/Math.max(4,n-sw.w);sw.l=c;sw.w=n},{passive:true});
for(const k of["touchend","touchcancel"])addEventListener(k,()=>{const s=sw;sw=null;if(!s||!s.e)return;const e=s.e,p=s.p,v=performance.now()-s.w>80?0:s.v,a=e[p];
  // Where it comes to rest: the browser finds the snap point, then it glides there
  e.style.scrollSnapType="";e[p]=a+v*260;const z=e[p];e.style.scrollSnapType="none";e[p]=a;let t0=0;
  const go=t=>{t0=t0||t;const q=Math.min(1,(t-t0)/380);e.style.scrollSnapType="none";e[p]=a+(z-a)*(1-(1-q)**3);if(q<1)an=requestAnimationFrame(go);else e.style.scrollSnapType=""};an=requestAnimationFrame(go)},{passive:true});
// After turning back, iOS leaves the installed app shifted up by the height of the status bar, although nothing can scroll there; after turning
// to the side it leaves it shifted DOWN by the same amount (scrollY and visualViewport.offsetTop are negative; Jo's screenshot, 2026-12-30).
// scrollTo() puts it back; it takes iOS a moment, so it is tried several times. If it stays shifted, body moves by the same amount
const V=W.visualViewport;let sh=0;
function level(last){if(navigator.standalone!==true)return;
  const back=()=>{W.scrollTo(0,1);W.scrollTo(0,0);R.scrollTop=0},put=s=>{if(s!==sh){sh=s;D.body.style.translate=s?"0 "+s+"px":""}};
  if(rot){const neg=()=>Math.round(Math.min(W.scrollY,V?V.offsetTop:0,-gr.call(R).top,0));let n=neg();if(n<0){back();n=neg()}if(n<0){if(last)put(n);return}}
  const f=D.activeElement;if(f&&/^(INPUT|TEXTAREA)$/.test(f.tagName))return rot?put(0):0;if(V&&V.scale>1.01)return rot?put(0):0;
  const off=()=>Math.round(Math.max(V?V.offsetTop:0,R.scrollHeight<=R.clientHeight+1?Math.max(W.scrollY,-gr.call(R).top):0));
  let s=off();if(s>0){back();s=off()}
  if(rot||s<=0)s=0;else if(!last)return;
  put(s)}
// The shift can also come later than the timers below; at most 12 tries for each turn, so that nothing goes round in circles
let lt=0;const late=()=>{if(rot&&D.body&&lt++<12)level(false)};addEventListener("scroll",late,{passive:true});if(V)for(const k of["scroll","resize"])V.addEventListener(k,late);
let tm=[];
function check(e){const c=turn();if(c===2||(e&&e.type==="orientationchange")||(c&&rot&&R.hasAttribute("data-veil")))veil();if(D.body)level(false);
  // Only a resize reaches the page by itself
  if(c===2&&!(e&&e.type==="resize"&&e.target===W))W.dispatchEvent(new Event("resize"));
  if(e){lt=0;tm.forEach(clearTimeout);tm=[60,150,300,500,800,1200,2000].map(t=>setTimeout(()=>{check();level(t>=500)},t))}}
turn();
addEventListener("resize",e=>{if(e.isTrusted)check(e)});addEventListener("orientationchange",check);addEventListener("pageshow",check);
D.addEventListener("visibilitychange",()=>{if(!D.hidden)check({})});if(screen.orientation&&screen.orientation.addEventListener)screen.orientation.addEventListener("change",check);
})();
// ---- End of portrait only ----
</script>
