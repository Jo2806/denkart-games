<script>
// ---- Portrait only (Jo, 2026-12-25): from gemeinsam/hochformat/, put in by einbauen.py. Do not change it here ----
// A phone always shows the portrait layout. iOS can't lock the orientation of a web app, so when the phone lies on its side, body is turned
// back: it stays where it was on the device, like in an app with a fixed orientation. Tablets and computers keep their landscape layout.
// The page itself notices nothing: sizes, touch points and rectangles are converted here, and the style sheet is rewritten for the turned
// page (vh, vw, safe areas, media queries). In portrait everything is the original.
(()=>{const W=window,D=document,R=D.documentElement,phone=Math.min(screen.width,screen.height)<600&&(navigator.maxTouchPoints>0||"ontouchstart"in W);if(!phone)return;
const own=(o,k)=>Object.getOwnPropertyDescriptor(o,k),dw=own(W,"innerWidth"),dh=own(W,"innerHeight");if(!dw||!dw.get||!dh||!dh.get)return;
const iw=()=>dw.get.call(W),ih=()=>dh.get.call(W);
let rot=0,vw=0,vh=0,key="";// rot: 90 = top of the phone on the left, -90 = on the right. vw, vh: the real window
const st=[...D.querySelectorAll("style")].map(e=>[e,e.textContent]);
const lx=(x,y)=>rot>0?vh-y:y,ly=(x,y)=>rot>0?x:vw-x;// window to page
const angle=()=>{let a=W.orientation;if(typeof a!=="number")a=screen.orientation?screen.orientation.angle:0;return a===270?-90:a};
function css(t){const w=vh,h=vw,a=rot>0?["left","right"]:["right","left"];
  return t.replace(/@media[^{]+\{/g,m=>m.replace(/\((min|max)-(width|height):\s*([\d.]+)px\)/g,(_,k,s,n)=>{const v=s==="width"?w:h;return(k==="min"?v>=+n:v<=+n)?"(min-width:0)":"(max-width:0)"})
      .replace(/\(max-aspect-ratio:\s*(\d+)\/(\d+)\)/g,(_,p,q)=>w/h<=p/q?"(min-width:0)":"(max-width:0)")
      .replace(/\(orientation:\s*(\w+)\)/g,(_,o)=>o==="portrait"?"(min-width:0)":"(max-width:0)"))
    .replace(/([\s(,:])(\d*\.?\d+)[sdl]?v([wh])\b/g,(_,p,n,s)=>p+"calc("+n+"*"+(s==="w"?w:h)/100+"px)")
    .replace(/env\(safe-area-inset-bottom,\s*0px\)/g,"min(34px,env(safe-area-inset-"+a[1]+",0px))").replace(/safe-area-inset-top/g,"safe-area-inset-"+a[0])
    .replace(/touch-action:(none|pan-y)/g,(_,v)=>"--own:"+v)+"html,body{--own:no}*{touch-action:none!important}"}
function turn(){const a=angle(),w=iw(),h=ih(),r=Math.abs(a)===90&&w>h?a:0,k=r?r+"|"+w+"|"+h:"";if(k===key)return false;
  key=k;rot=r;vw=w;vh=h;R.toggleAttribute("data-turned",!!r);
  for(const[e,t]of st)e.textContent=r?"body{overflow:hidden auto}"+css(t)+"html{overflow:hidden!important}body{position:absolute!important;left:0;top:0;margin:0!important;width:"+h+"px!important;height:"+w+"px!important;transform:"+(r>0?"translateY("+h+"px) rotate(-90deg)":"translateX("+w+"px) rotate(90deg)")+"!important;transform-origin:0 0!important}":t;
  return true}
// What the page reads
Object.defineProperty(W,"innerWidth",{configurable:true,get:()=>rot?vh:iw(),set:dw.set});
Object.defineProperty(W,"innerHeight",{configurable:true,get:()=>rot?vw:ih(),set:dh.set});
for(const C of[W.MouseEvent,W.PointerEvent,W.Touch]){if(!C)continue;const p=C.prototype,x=own(p,"clientX"),y=own(p,"clientY");if(!x||!y||!x.get)continue;
  Object.defineProperty(p,"clientX",{...x,get(){const a=x.get.call(this);return rot?lx(a,y.get.call(this)):a}});
  Object.defineProperty(p,"clientY",{...y,get(){const b=y.get.call(this);return rot?ly(x.get.call(this),b):b}})}
const box=q=>rot&&(q.width||q.height)?new DOMRect(rot>0?vh-q.bottom:q.top,rot>0?q.left:vw-q.right,q.height,q.width):q,gr=Element.prototype.getBoundingClientRect,rr=Range.prototype.getBoundingClientRect;
Element.prototype.getBoundingClientRect=function(){return box(gr.call(this))};Range.prototype.getBoundingClientRect=function(){return box(rr.call(this))};
const ep=D.elementFromPoint;D.elementFromPoint=function(x,y){return rot?ep.call(D,rot>0?y:vw-y,rot>0?vh-x:x):ep.call(D,x,y)};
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
// After turning back, iOS leaves the installed app shifted up by the height of the status bar, although nothing can scroll there. scrollTo() puts
// it back; it takes iOS a moment, so it is tried several times. If it stays shifted, body moves down by the same amount
const V=W.visualViewport,app=navigator.standalone===true;let sh=0;
function level(last){if(!app)return;const f=D.activeElement;if(f&&/^(INPUT|TEXTAREA)$/.test(f.tagName))return;if(V&&V.scale>1.01)return;
  const off=()=>Math.round(Math.max(V?V.offsetTop:0,R.scrollHeight<=R.clientHeight+1?Math.max(W.scrollY,-gr.call(R).top):0));
  let s=off();if(s>0){W.scrollTo(0,0);R.scrollTop=0;s=off()}
  if(rot||s<=0)s=0;else if(!last)return;
  if(s!==sh){sh=s;D.body.style.translate=s?"0 "+s+"px":""}}
let tm=[];
function check(e){const c=turn();if(D.body)level(false);
  // Only a resize reaches the page by itself
  if(c&&!(e&&e.type==="resize"&&e.target===W))W.dispatchEvent(new Event("resize"));
  if(e){tm.forEach(clearTimeout);tm=[60,150,300,500,800,1200,2000].map(t=>setTimeout(()=>{check();level(t>=500)},t))}}
turn();
addEventListener("resize",e=>{if(e.isTrusted)check(e)});addEventListener("orientationchange",check);addEventListener("pageshow",check);
D.addEventListener("visibilitychange",()=>{if(!D.hidden)check({})});if(screen.orientation&&screen.orientation.addEventListener)screen.orientation.addEventListener("change",check);
})();
// ---- End of portrait only ----
</script>
