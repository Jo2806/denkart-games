// ---- Pointer to the help (Jo, 2027-01-02): from gemeinsam/hinweis/, put in by einbauen.py. Do not change it here ----
// Players shall learn that the help is behind the "?" at the top. Two things show it, nothing else does:
// 1. On the start screen the word "Anleitung" unfolds beside the "?" and folds back into it, twice for every game type that is new to the player
// (Klassisch stands for the new game), and no more once the help was opened there. Never by itself during a puzzle.
// 2. When the help is closed it shrinks into the "?", on the start screen and during a puzzle.
// dk-hw-<prefix> = {"type": how often shown}, 2 = done. Types played before this existed (statistics) are not new
// Runs once the whole script has: SX stands below the help
Promise.resolve().then(()=>{const KEY="dk-hw-"+SX.p,q=$("hp0"),st=$("start"),root=document.documentElement,still=()=>!q.animate||matchMedia("(prefers-reduced-motion:reduce)").matches,
  pick=()=>typeof cfgMd==="string"?cfgMd:cfg.md;
let M=null;try{M=JSON.parse(ls.get(KEY))}catch(e){}
const save=()=>ls.set(KEY,JSON.stringify(M));
if(!M||typeof M!=="object"){M={};try{const D=JSON.parse(ls.get(SX.p+"stat"))||{};for(const o of[D.a,D.o])for(const k in o||{})M[k.split("|")[0]]=2}catch(e){}
  if(ls.get("dk-hn-"+SX.p)==="x")M.classic=2;try{localStorage.removeItem("dk-hn-"+SX.p)}catch(e){}save()}
// The "?" beats once, with a thin ring
const beat=b=>{const s=b.querySelector("x-ic,span,svg")||b,r=(k,w,a,o)=>({transform:"scale("+k+")",borderRadius:"50%",boxShadow:"0 0 0 "+w+"px color-mix(in srgb,var(--gold) "+a+"%,transparent)",offset:o});if(!still())s.animate([r(1,0,70,0),r(1.3,6,50,.45),r(1,12,0,1)],{duration:700,easing:"ease-out"})};
// Is the button in sight, with no window above it? If not, look again later
const free=()=>{const r=q.getBoundingClientRect();if(!r.width||document.hidden)return false;const e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return!!e&&q.contains(e)};
let tm=0,w=null,last="",pl=[];
// Once unfolded, "?" and word pulse six times: a gold ring runs outwards, the ground lights up, the "?" grows (Jo, 2027-01-02: more striking, and longer)
const pulse=()=>{if(still())return;const g=(w,a,b,o)=>({boxShadow:"0 0 0 "+w+"px color-mix(in srgb,var(--gold) "+a+"%,transparent)",backgroundColor:"color-mix(in srgb,var(--gold) "+b+"%,transparent)",offset:o}),T={duration:950,delay:450,iterations:6,easing:"ease-out"};
  pl=[q.animate([g(0,85,0,0),g(5,60,30,.35),g(15,0,0,1)],T),q.firstElementChild.animate([{transform:"none"},{transform:"scale(1.28)",offset:.35},{transform:"none"}],T)]};
const fold=b=>{clearTimeout(tm);if(!w)return;const o=w;w=null;pl.forEach(a=>a.cancel());pl=[];q.classList.remove("hn-o");q.parentNode.style.translate="";const end=()=>{if(w)return;q.classList.remove("hn-i");o.remove();if(b)beat(q)};still()?end():setTimeout(end,520)};
const show=()=>{q.querySelectorAll(".hn-w").forEach(e=>e.remove());w=document.createElement("span");w.className="hn-w";w.setAttribute("aria-hidden","true");w.textContent=$t("Anleitung");q.append(w);q.classList.add("hn-i");
  const W=w.offsetWidth+12,p=q.parentNode,b=p.getBoundingClientRect(),z=b.width/p.offsetWidth||1,g=document.createRange();q.style.setProperty("--hw",W+"px");
  // Beside a long title the bar would run into it: then it moves up for that time
  g.selectNodeContents(st.querySelector("h1 .l1"));const t=g.getBoundingClientRect(),up=b.left-(W+6)*z<t.right?b.bottom+4*z-t.top-t.height*.13:0;if(up>0)p.style.translate="0 "+-Math.min(up/z,Math.max(0,b.top/z-4))+"px";
  q.offsetWidth;q.classList.add("hn-o");pulse();tm=setTimeout(()=>fold(true),6500)};
const wait=(k,n)=>{tm=setTimeout(()=>{if(st.hidden||last!==k)return;if(!free())return n&&wait(k,n-1);M[k]=(M[k]||0)+1;save();show()},900)};
const look=()=>{if(st.hidden){last="";return fold()}const k=pick();if(k===last)return;last=k;fold();if((M[k]||0)<2)wait(k,40)};
new MutationObserver(look).observe($("mdn"),{childList:true,characterData:true,subtree:true});new MutationObserver(look).observe(st,{attributes:true,attributeFilter:["hidden"]});look();
const op=HELP.open;HELP.open=function(){M[st.hidden?SX.now():pick()]=2;save();fold();return op.apply(this,arguments)};
// The window itself closes at once as always; a copy of it flies, so nothing has to wait. The countdown of a challenge (html.ch-w) has its own flight
document.addEventListener("click",e=>{if(!e.isTrusted)return;if(w&&e.target.closest&&e.target.closest("button,a,input,select,label,[role=button],[data-i]"))fold();
  const o=$("mo")||$("hm"),m=o.querySelector(".hf");if(!m||o.hidden||still()||root.classList.contains("ch-w")||!(e.target===o||o.contains(e.target)&&e.target.closest(".hx,#hpok")))return;
  const b=st.hidden?$("hp")||$("help"):q,a=b.getBoundingClientRect(),r=m.getBoundingClientRect(),z=r.width/m.offsetWidth||1;if(!a.width)return;
  const c=o.cloneNode(true),n=c.querySelector(".hf"),E={duration:850,easing:"cubic-bezier(.6,.05,.3,1)",fill:"both"};c.inert=true;c.style.pointerEvents="none";c.setAttribute("aria-hidden","true");o.after(c);c.querySelector(".hf-sc").scrollTop=m.querySelector(".hf-sc").scrollTop;
  c.animate([{},{backgroundColor:"transparent",backdropFilter:"none"}],E);n.animate([{transform:"none",opacity:1},{opacity:1,offset:.85},{transform:"translate("+(a.left+a.width/2-r.left-r.width/2)/z+"px,"+(a.top+a.height/2-r.top-r.height/2)/z+"px) scale(.04)",opacity:0}],E);
  setTimeout(()=>{c.remove();if(b.offsetWidth)beat(b)},850)},true)});
// ---- End of the pointer to the help ----
