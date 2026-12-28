// ---- Demo version (Jo, 2026-12-26): from gemeinsam/demo/, put in by einbauen.py. Do not change it here ----
// dk-demo = "1": demo version, anything else: full version (default). Set in the settings of the start page, so far only for trying it out.
// Free in the demo: every game in Klassisch and Klein (Wordle up to 4 letters) with all difficulties, and one Tagesrätsel a day: the game changes daily.
// Nothing can be bought yet, the button of the purchase window only switches to the full version.
const DM=(()=>{const CUR="CUR_",H=document.documentElement,host=()=>document.querySelector("body>.r")||document.body;
// Order of the game of the day. Changing it changes every day
const DAYS=["sudoku","kakuro","tsunagi","slitherlink","kazu","denki","hanjie","gattai","paketto","tentai","michi","kagami","bruecken","kakurasu","bitto","meirei","wordle","akari","to","skyline","schiffe","senro"];
const on=()=>ls.get("dk-demo")==="1",day=()=>{const d=new Date();return DAYS[Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)%DAYS.length]};
const LOCK='<svg class="dmk" viewBox="0 0 46 63" aria-hidden="true"><path d="M11.700 32V15.100a11.300 11.300 0 0 1 22.700 0V20.600" fill="none" stroke="currentColor" stroke-width="4.800" stroke-linecap="round"/><path fill-rule="evenodd" fill="currentColor" d="M8 30.200H38a6 6 0 0 1 6 6V56a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6V36.200a6 6 0 0 1 6-6ZM23 40a3.700 3.700 0 0 0-1.700 7L20.300 52.500H25.700L24.700 47A3.700 3.700 0 0 0 23 40Z"/></svg>';
const OK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.500l4.600 4.600L19 7.500"/></svg>';
const el=(tag,id,html)=>{const e=document.createElement(tag);e.id=id;e.innerHTML=html;e.hidden=true;return e};
// Games, variants, sizes: einbauen.py counts them for the start page, which notes them for the games. A game that finds none shows none, never an old number.
const NUM=NUM_||(ls.get("dk-num")||"").split(",").filter(Boolean);if(NUM_)ls.set("dk-num",NUM.join());
const v=el("button","dmv",LOCK+'<span><span class="dmn"><span>'+$t("Voll<i>version</i> freischalten")+'</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></span>'+(NUM.length===3?"<small>"+$t("<b>{a}</b> Spiele<u></u><b>{b}</b> Spielvarianten<u></u><b>∞</b> Rätselbücher",{a:NUM[0],b:NUM[1]})+"</small>":"")+'</span>');
const h=el("div","dmh",LOCK+'<div role="status"><b></b><span></span></div><button>'+$t("Ansehen")+"</button>");
const s=el("div","dms",'<div class="dms" role="dialog" aria-modal="true" aria-labelledby="dmq">'+LOCK+'<h2 id="dmq">'+$t("Voll<i>version</i>")+"</h2>"+(NUM.length===3?'<div class="dmz"><div><b>'+NUM[0]+"</b>"+$t("Spiele")+"</div><div><b>"+NUM[1]+"</b>"+$t("Spielvarianten")+"</div><div><b>∞</b>"+$t("Rätselbücher")+"</div></div>":"")+"<ul>"+[$t("Unbegrenzt Rätsel in der App spielen"),$t("Beliebig viele Rätselbücher drucken"),$t("Alle Größen, von Klein bis Mega"),$t("Einmal zahlen, kein Abo"),$t("Keine Werbung, kein Konto")].map(t=>"<li>"+OK+t+"</li>").join("")+'</ul><button class="dmy">'+$t("Freischalten für 4,99 €")+"</button><p>"+$t("Nur zum Ausprobieren, es wird nichts gekauft.")+'</p><div class="dmf"><button class="dml">'+$t("Vielleicht später")+'</button><button class="dmr">'+$t("Kauf wiederherstellen")+"</button></div></div>");
host().append(h,s);H.style.setProperty("--dmt",JSON.stringify($t("Heute gratis")));
let tm=0;const say=(b,t,go)=>{h.querySelector("b").textContent=b;h.querySelector("span").textContent=t;h.querySelector("button").hidden=!go;h.hidden=false;clearTimeout(tm);tm=setTimeout(()=>h.hidden=true,5000)};
const hint=n=>say(n,$t("Nur in der Vollversion"),true);
const buy=()=>{h.hidden=true;s.hidden=false;s.querySelector(".dmy").focus({preventScroll:true})},shut=()=>{s.hidden=true};
v.onclick=h.querySelector("button").onclick=buy;s.onclick=e=>{if(e.target===s)shut()};s.querySelector(".dml").onclick=shut;
s.querySelector(".dmr").onclick=()=>{shut();say($t("Noch kein Kauf vorhanden"),$t("Das geht erst in der App aus dem Store."))};
s.querySelector(".dmy").onclick=()=>{ls.set("dk-demo","0");shut();ui();say($t("Die Vollversion ist frei"),$t("Zurück zur Demoversion: in den Einstellungen ganz unten."))};
addEventListener("keydown",e=>{if(e.key==="Escape"&&!s.hidden){shut();e.stopImmediatePropagation()}},true);
let ui=()=>{};const look=()=>{const o=on();H.classList.toggle("dm-on",o);H.classList.toggle("dm-day",o&&day()===CUR);v.hidden=!o;if(!o)h.hidden=true};
if(CUR!=="start"){
  // The choice of the game: cfg everywhere, in Wordle cfgMd and N
  const W=CUR==="wordle",D=W?"tag":"daily",md=()=>W?cfgMd:cfg.md,free=m=>m==="classic"||m===D&&day()===CUR;
  // Takes back what the demo doesn't include, e.g. chosen earlier in the full version
  const fix=()=>{look();H.classList.toggle("dm-tag",W&&md()==="tag");if(!on())return false;let c=false;
    if(!free(md())){c=true;if(W){cfgMd="classic";ls.set("wq-md",cfgMd)}else cfg.md="classic"}
    if(W){if(md()!=="tag"&&N>4){c=true;N=4;ls.set("wq-len",4)}}
    else if(md()==="classic"&&(cfg.sz!=="klein"||cfg.auto===false)){c=true;cfg.sz="klein";if(cfg.cnt){cfg.cnt=Object.assign({},SZ.klein.cnt);cfg.auto=true}}
    if(c&&!W)saveCfg();H.classList.toggle("dm-tag",W&&md()==="tag");return c};
  const draw=()=>{if($("start").hidden)return;if(W)showStart();else{cfgUI();if(typeof showDemo==="function")showDemo()}fitStart()};
  ui=()=>{fix();draw()};
  $("two").after(v);
  // Taps on a lock never reach the game
  document.addEventListener("click",e=>{if(!on()||!e.target.closest)return;const b=e.target.closest("#szs .len,#lens .len,#mdl .mo,#flb");if(!b)return;let n="";
    if(b.id==="flb")n=$t("Eigene Flotte");else if(b.dataset.m){if(!free(b.dataset.m))n=MD[b.dataset.m].n}
    else if(b.dataset.s){if(b.dataset.s!=="klein")n=SZ[b.dataset.s].n}else if(md()!=="tag"&&+b.textContent>4)n=$t("{n} Buchstaben",{n:b.textContent});
    if(n){e.preventDefault();e.stopImmediatePropagation();hint(n)}},true);
  document.addEventListener("click",e=>{if(on()&&e.target.closest&&e.target.closest("#mdl .mo")&&fix())draw()});
  // Every other way to a new puzzle (end of a game, after a continued one) keeps to the demo too
  const n0=newGame;newGame=function(){fix();return n0.apply(this,arguments)};
  if(typeof newDuel==="function"){const d0=newDuel;newDuel=function(){if(on()){hint($t("Duell"));return}return d0.apply(this,arguments)}}
  // The gold tile on the start page leads straight to the Tagesrätsel
  let t="";try{t=sessionStorage.getItem("dk-day");sessionStorage.removeItem("dk-day")}catch(e){}
  if(t===CUR&&on()&&free(D)){if(W){cfgMd=D;ls.set("wq-md",D)}else{cfg.md=D;saveCfg()}}
  ui();const o0=on();addEventListener("pageshow",e=>{if(e.persisted&&on()!==o0)location.reload()});
  // Midnight: another game is free
  let k=day();document.addEventListener("visibilitychange",()=>{if(!document.hidden&&on()&&day()!==k){k=day();ui()}});
}
return{on,day,v,look,set ui(f){ui=f}}})();
// ---- End of the demo version ----
