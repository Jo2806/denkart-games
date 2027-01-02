// ---- Start screen (Jo, 2026-12-25): from gemeinsam/start/, put in by einbauen.py. Do not change it here ----
// The options are points on a line. A tap on a point is an ordinary click; whoever drags along the line chooses the nearest point.
// The row keeps the pointer, because a game draws its points anew after every choice
{const st=$("start");let row=null,x0=0,id=0,on=false;
const near=x=>{let b=null,d=1e9;for(const c of row.children){const r=c.getBoundingClientRect(),e=Math.abs(x-r.left-r.width/2);if(!c.disabled&&e<d){d=e;b=c}}return b};
st.addEventListener("pointerdown",e=>{const r=e.target.closest(".df,.lens");if(!r||e.button)return;row=r;x0=e.clientX;id=e.pointerId;on=false});
st.addEventListener("pointermove",e=>{if(!row||e.pointerId!==id)return;if(!on){if(Math.abs(e.clientX-x0)<8)return;on=true;row.setPointerCapture(id)}
  const b=near(e.clientX);if(b&&!b.classList.contains("on"))b.click()});
for(const t of["pointerup","pointercancel"])st.addEventListener(t,e=>{if(e.pointerId===id)row=null})}
// The example lies on a fan (Jo, 2026-12-27): behind it the next two game types of the list, with the same small pictures as there.
// Every game writes the name of the chosen type into #mdn, that is the sign to look again. The Tagesrätsel has no picture of its own and is left out
{const b=$("start").querySelector(".sbx"),f=document.createElement("span");f.className="fan";f.setAttribute("aria-hidden","true");b.before(f);f.append(b);let was;
const draw=()=>{const P=typeof pvSvg==="function"?pvSvg:typeof kPv==="function"?kPv:typeof miniSVG==="function"?miniSVG:typeof mini==="function"?mini:exSVG,
    now=typeof cfgMd==="string"?cfgMd:cfg.md,A=GRP.flatMap(g=>g[1]),i=A.indexOf(now);if(now===was||i<0)return;was=now;
  const n=[...A.slice(i+1),...A.slice(0,i)].filter(k=>k!=="daily"&&k!=="tag").slice(0,2);
  f.querySelectorAll(".fcd").forEach(c=>c.remove());b.insertAdjacentHTML("beforebegin",'<span class="fcd c2">'+P(n[1])+'</span><span class="fcd c1">'+P(n[0])+"</span>")};
new MutationObserver(draw).observe($("mdn"),{childList:true});Promise.resolve().then(draw)}
// The round arrow at the top left (Jo, 2027-01-02): back to the start page, which shows the half one came from by itself (Spiele or Challenge, ch-mode).
// A link like the pearl "Hauptmenü", so the band takes care of the installed app
{const a=document.createElement("a");a.className="zb0";a.id="zb0";a.href="../";a.draggable=false;a.setAttribute("aria-label",$t("Zur Startseite"));
a.innerHTML='<svg viewBox="0 0 11 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.2 1.8 2 9l7.2 7.2"/></svg>';$("start").prepend(a)}
// Where the buttons at the top right end, always as if the word "Anleitung" were folded (gemeinsam/hinweis/). Otherwise a type chosen while the word is there made the
// title small for no reason (Jo, 2027-01-02). "?" is as wide as its neighbour; offsetTop knows nothing of the shift upwards
function sttBox(){const s=$("start"),q=s.querySelector(".stt"),b=q.getBoundingClientRect(),z=b.width/q.offsetWidth||1;
  return{left:b.left+$("hp0").getBoundingClientRect().width-$("st0").getBoundingClientRect().width,bottom:s.getBoundingClientRect().top+(q.offsetTop+q.offsetHeight)*z}}
// In the installed app on iPhone and iPad (html.gt) iOS softens everything up to about 30px below the status bar, so the buttons start as low there
// as the bar on the game screen (Jo, 2026-12-27). Nothing else moves: they only use the free room above the title as it is drawn, and never go up.
function barLow(){const a=$("zb0");if(a)zbFit();if(document.documentElement.classList.contains("gt"))barDown();if(a)a.style.top=$("start").querySelector(".stt").style.top}
// Where the title stands beside the bar (low screens), it would lie under the arrow: then bar and arrow get smaller and move up, and the title goes down
// into the gap above the card as far as it has to. The card never moves
function zbFit(){const s=$("start"),q=s.querySelector(".stt"),a=$("zb0"),h1=s.querySelector("h1"),r=document.createRange();h1.style.translate=a.style.visibility="";r.selectNodeContents(h1.querySelector(".l1"));
  const over=()=>{a.style.top=q.style.top;const t=r.getBoundingClientRect(),b=a.getBoundingClientRect(),z=b.width/a.offsetWidth||1;return(b.bottom-t.top-t.height*.13)/z+5};
  let o=over();for(const[w,h,i,y]of[[42,42,26,6],[40,40,25,4],[38,38,24,2]]){if(o<=0)return;if(s.style.getPropertyValue("--s-ih")>h+"px"){s.style.setProperty("--s-ib",w+"px");s.style.setProperty("--s-ih",h+"px");s.style.setProperty("--s-ii",i+"px")}q.style.top=y+"px";o=over()}
  if(o>0){const c=s.querySelector(".blk").getBoundingClientRect(),l=[...h1.children].filter(e=>e.offsetWidth).pop().getBoundingClientRect(),z=c.width/s.querySelector(".blk").offsetWidth||1;h1.style.translate="0 "+Math.max(0,Math.min(o,(c.top-l.bottom)/z-4)).toFixed(1)+"px";
  // no room at all (320 x 454, where the page scrolls): then only the pearl leads back
  if(over()>4)a.style.visibility="hidden"}}
function barDown(){const s=$("start"),q=s.querySelector(".stt"),z=q.getBoundingClientRect().width/q.offsetWidth||1,low=document.body.classList.contains("zm")?24:innerHeight<=700?22:32,
    r=document.createRange();r.selectNodeContents(s.querySelector("h1 .l1"));const t=r.getBoundingClientRect(),b=sttBox(),
    // the page begins 12px below the status bar; .13: free room above the capitals in the line
    free=(t.top+t.height*.13-b.bottom)/z-6;
  const y=q.offsetTop,n=Math.min(low-12,y+Math.floor(free));if(n>y)q.style.top=n+"px"}
// Shows the start screen (html.sr) when the page is read, the fonts are there (0.6 s at most) and everything has its place.
// In the installed app on iPhone and iPad a game uses the screen down to its lower edge (viewport-fit=cover), the start page doesn't. iOS makes that
// change only after the new page has come up, and moved it before everyone's eyes (Jo, 2026-12-30). So wait there until nothing has moved for
// 0.1 s, or 0.45 s while no safe area is known (older devices have none), 0.8 s at most
{const calm=f=>{if(navigator.standalone!==true)return f();const p=document.createElement("div");p.style.cssText="position:fixed;visibility:hidden;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)";document.body.append(p);const t0=performance.now();let was="",t=t0;
    const k=()=>{const n=performance.now(),e=p.offsetHeight,v=window.visualViewport,w=[e,innerWidth,innerHeight,v?Math.round(v.offsetTop):0].join();if(w!==was){was=w;t=n}
      if(n-t>=(e?100:450)||n-t0>800){p.remove();fitGap();dispatchEvent(new Event("resize"));return f()}requestAnimationFrame(k)};requestAnimationFrame(k)},
  show=()=>calm(()=>{try{fitStart()}catch(e){}document.documentElement.classList.add("sr");const s=$("start");if(s.animate&&!s.hidden&&!matchMedia("(prefers-reduced-motion: reduce)").matches)s.animate([{opacity:0},{opacity:1}],160)}),
  wait=()=>{const f=document.fonts&&document.fonts.ready;f?Promise.race([f,new Promise(r=>setTimeout(r,600))]).then(show):show()};
document.readyState==="loading"?document.addEventListener("DOMContentLoaded",wait):wait()}
// ---- End of the start screen ----
