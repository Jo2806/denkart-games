// ---- Start screen (Jo, 2026-12-25): from gemeinsam/start/, put in by einbauen.py. Do not change it here ----
// The options are points on a line. A tap on a point is an ordinary click; whoever drags along the line chooses the nearest point.
// The row keeps the pointer, because a game draws its points anew after every choice
{const st=$("start");let row=null,x0=0,id=0,on=false;
const near=x=>{let b=null,d=1e9;for(const c of row.children){const r=c.getBoundingClientRect(),e=Math.abs(x-r.left-r.width/2);if(!c.disabled&&e<d){d=e;b=c}}return b};
st.addEventListener("pointerdown",e=>{const r=e.target.closest(".df,.lens");if(!r||e.button)return;row=r;x0=e.clientX;id=e.pointerId;on=false});
st.addEventListener("pointermove",e=>{if(!row||e.pointerId!==id)return;if(!on){if(Math.abs(e.clientX-x0)<8)return;on=true;row.setPointerCapture(id)}
  const b=near(e.clientX);if(b&&!b.classList.contains("on"))b.click()});
for(const t of["pointerup","pointercancel"])st.addEventListener(t,e=>{if(e.pointerId===id)row=null})}
// In the installed app on iPhone and iPad (html.gt) iOS softens everything up to about 30px below the status bar, so the buttons start as low there
// as the bar on the game screen (Jo, 2026-12-27). Nothing else moves: they only use the free room above the title as it is drawn, and never go up.
function barLow(){if(!document.documentElement.classList.contains("gt"))return;
  const s=$("start"),q=s.querySelector(".stt"),z=q.getBoundingClientRect().width/q.offsetWidth||1,low=document.body.classList.contains("zm")?24:innerHeight<=700?22:32,
    r=document.createRange();r.selectNodeContents(s.querySelector("h1 .l1"));const t=r.getBoundingClientRect(),b=q.getBoundingClientRect(),
    // the page begins 12px below the status bar; .13: free room above the capitals in the line
    free=b.left-6*z>=t.right?1e4:(t.top+t.height*.13-b.bottom)/z-6;
  const y=q.offsetTop,n=Math.min(low-12,y+Math.floor(free));if(n>y)q.style.top=n+"px"}
// ---- End of the start screen ----
