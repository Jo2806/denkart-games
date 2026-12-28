// ---- Band of the games (Jo, 2026-12-24): from gemeinsam/band/, put in by einbauen.py. Do not change it here ----
// Swiping only browses, a tap opens a game. Order as on the start page (dk-ord), column by column
{const CUR="CUR_",GM=[
GAMES_
];
const box=$("dkbd"),rw=box.firstElementChild;
// Only the favourites of the start page (dk-fav; Jo, 2026-12-25). All games only until the first star was
// tapped; with all stars taken away again, "Hauptmenü" lies there alone (Jo, 2026-12-25)
{let f=null;try{f=JSON.parse(localStorage.getItem("dk-fav"))}catch(e){}if(Array.isArray(f))GM.splice(0,GM.length,...GM.filter(g=>f.includes(g[0])))}
let ord=[];try{ord=JSON.parse(localStorage.getItem("dk-ord"))||[]}catch(e){}
if(Array.isArray(ord)&&ord.length){const at=g=>{const i=ord.indexOf(g[0]);return i<0?99:i};GM.sort((a,b)=>at(a)-at(b))}
// Between the last and the first game: the start page, with the four tiles of the app icon (Jo, 2026-12-24); the first one the o with the cross, cut out (Jo, 2026-12-28)
const O='<g class="pop" style="--i:0"><path fill="var(--tx)" fill-rule="evenodd" d="M41 38.5a17.5 17.5 0 1 0 35 0a17.5 17.5 0 1 0-35 0zM58.50 34.26L64.08 28.68A3 3 0 0 1 68.32 32.92L62.74 38.50L68.32 44.08A3 3 0 0 1 64.08 48.32L58.50 42.74L52.92 48.32A3 3 0 0 1 48.68 44.08L54.26 38.50L48.68 32.92A3 3 0 0 1 52.92 28.68z"/></g>';
const tile=(x,y,c,i)=>'<g class="pop" style="--i:'+i+'"><rect x="'+x+'" y="'+y+'" width="35" height="35" rx="9" fill="var(--'+c+')"/></g>';
// A single favourite (Jo, 2026-12-25): in its own game only "Hauptmenü"; in the others it lies to the right of "Hauptmenü", nothing repeats
if(GM.length===1&&GM[0][0]===CUR)GM.pop();
const two=GM.length===1;
GM[two?"unshift":"push"](["menu",$t("Haupt<i>menü</i>"),'<svg viewBox="0 0 160 120" width="100%" aria-hidden="true">'+O+tile(84,21,"dk-g",1)+tile(41,64,"dim",3)+tile(84,64,"tx",2)+"</svg>"]);
const url=id=>id==="menu"?"../":"../"+id+"/"+id+".html";
// The list stands there several times, so the band never ends; after every swipe it jumps back to the middle copy (number C) unseen.
// With few favourites it takes more copies: at least 10 pearls on each side. "Hauptmenü" alone or with a single favourite stands there once
const n=GM.length,C=n>2?Math.ceil(10/n):0;rw.classList.toggle("one",n<2);rw.classList.toggle("two",two);
rw.innerHTML=[...Array(2*C+1).keys()].map(k=>GM.map(([id,name,svg])=>'<div class="bd-ti"><a draggable="false" data-g="'+id+'" href="'+url(id)+'"'+(k===C?id===CUR?' aria-current="page"':"":' tabindex="-1" aria-hidden="true"')+'><span class="bd-pc">'+svg+'</span><span class="bd-rg"></span><b>'+(id==="menu"?name:DKN.w(id))+"</b></a></div>").join("")).join("");
DKN.pics();
const T=[...rw.children],A=T.map(t=>t.firstChild),home=two?0:C*n+n-1;
let on=null,tm=0,seen=0,go=null;
const step=()=>T[1]?T[1].offsetLeft-T[0].offsetLeft:T[0].offsetWidth;
const jump=x=>{rw.style.scrollSnapType="none";rw.scrollLeft=x;rw.style.scrollSnapType=""};
// Pearl and name grow on the way into the middle and shrink on the way out, together with the finger (--bd-a, see the CSS)
function lay(){const p=step();if(!p)return;const x=rw.scrollLeft/p;
  T.forEach((t,i)=>{const d=Math.max(0,1-Math.abs(i-x)),a=d*d*(3-2*d);if(t.a!==a){t.a=a;A[i].style.setProperty("--bd-a",a.toFixed(4));t.style.zIndex=a>.5?1:0}})}
function rest(){const p=step();if(!p)return;let i=Math.round(rw.scrollLeft/p);const m=C*n+i%n;if(m!==i){jump(rw.scrollLeft+(m-i)*p);i=m}lay();
  if(on!==i){const first=on===null;if(!first)A[on].classList.remove("play","in");on=i;A[i].classList.add("play");if(!first)A[i].classList.add("in")}
  if(go===i%n){go=null;setTimeout(()=>open(A[i]),220)}}
const open=a=>{if(a.dataset.g!=="menu")try{sessionStorage.setItem("dk-at",a.dataset.g)}catch(e){}leave(a.href)};
// On the Home Screen iOS turns a swipe from the edge into back and forward. Pages are replaced there, so that nothing is left to swipe to (Jo, 2026-12-28)
const leave=u=>{if(navigator.standalone)location.replace(u);else location.href=u};
document.addEventListener("click",e=>{const l=!e.defaultPrevented&&navigator.standalone&&e.target.closest("a[href]");if(l&&!l.target&&!l.hasAttribute("download")&&l.origin===location.origin){e.preventDefault();leave(l.href)}});
// Every time the start screen appears, "Hauptmenü" (the last of the list, the first with a single favourite) is in the middle again (Jo, 2026-12-25)
function init(){const p=step();if(p===seen)return;if(!seen&&on!==null){A[on].classList.remove("play","in");on=null}seen=p;if(p){jump((on===null?home:on)*p);rest()}}
rw.addEventListener("scroll",()=>{lay();clearTimeout(tm);tm=setTimeout(rest,140)},{passive:true});
rw.addEventListener("pointerdown",()=>{go=null});
// A neighbour moves into the middle first, then it opens. A tap on the current game only plays its example again
rw.addEventListener("click",e=>{const a=e.target.closest("a");if(!a)return;if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();const i=A.indexOf(a),p=step();
  if(i!==Math.round(rw.scrollLeft/p)){go=a.dataset.g===CUR?null:i%n;rw.scrollTo({left:i*p,behavior:"smooth"})}
  else if(a.dataset.g!==CUR)open(a);else{a.classList.remove("play","in");void a.offsetWidth;a.classList.add("play","in")}});
// Back from another game: the page may come out of the browser's memory as it was left
addEventListener("pageshow",e=>{if(e.persisted&&step()){A[on].classList.remove("play","in");on=null;jump(home*step());rest()}});
const o=new ResizeObserver(init);o.observe(box);o.observe(T[0]);init()}
// ---- End of the band ----
