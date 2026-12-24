// ---- Start screen (Jo, 2026-12-25): from gemeinsam/start/, put in by einbauen.py. Do not change it here ----
// The options are points on a line. A tap on a point is an ordinary click; whoever drags along the line chooses the nearest point.
// The row keeps the pointer, because a game draws its points anew after every choice
{const st=$("start");let row=null,x0=0,id=0,on=false;
const near=x=>{let b=null,d=1e9;for(const c of row.children){const r=c.getBoundingClientRect(),e=Math.abs(x-r.left-r.width/2);if(!c.disabled&&e<d){d=e;b=c}}return b};
st.addEventListener("pointerdown",e=>{const r=e.target.closest(".df,.lens");if(!r||e.button)return;row=r;x0=e.clientX;id=e.pointerId;on=false});
st.addEventListener("pointermove",e=>{if(!row||e.pointerId!==id)return;if(!on){if(Math.abs(e.clientX-x0)<8)return;on=true;row.setPointerCapture(id)}
  const b=near(e.clientX);if(b&&!b.classList.contains("on"))b.click()});
for(const t of["pointerup","pointercancel"])st.addEventListener(t,e=>{if(e.pointerId===id)row=null})}
// ---- End of the start screen ----
