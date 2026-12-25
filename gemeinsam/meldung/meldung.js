// ---- Messages (Jo, 2026-12-25): the same block in every game, source gemeinsam/meldung/.
// c: color of the frame (variants), or a number: at least this many milliseconds. Long texts stay longer.
// On the game screen the message lies in the middle of the title, so it covers neither the head bar nor, with one line, the board.
let tt;function toast(m,c){const t=$("toast"),col=typeof c==="string"?c:"",h=document.querySelector(".gs-tt"),r=h&&h.getBoundingClientRect();
  t.textContent=m;t.classList.toggle("vt",!!col);t.style.setProperty("--tc",col);
  if(r&&r.height){const z=r.height/h.offsetHeight||1;t.style.top=r.top/z+Math.max(2,(h.offsetHeight-t.offsetHeight)/2)+"px"}else t.style.top="";
  t.classList.add("on");clearTimeout(tt);tt=setTimeout(()=>t.classList.remove("on"),Math.max(2200,900+45*String(m).length,+c||0))}
// ---- End of the messages ----
