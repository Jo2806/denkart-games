// ---- Demo version (Jo, 2026-12-26): from gemeinsam/demo/, put in by einbauen.py. Do not change it here ----
// dk-demo = "1": demo version, anything else: full version (default). Set in the settings of the start page, so far only for trying it out.
// Free in the demo: every game in Klassisch and Klein (Wordle up to 4 letters, Shiki up to 6 characters) with all difficulties, and one Tagesrätsel a day in a game of the player's choice (Jo, 2026-12-30): the first one started counts, dk-dg keeps its date and game.
// Nothing can be bought yet, the button of the purchase window only switches to the full version.
const DM=(()=>{const CUR="CUR_",H=document.documentElement,host=()=>document.querySelector("body>.r")||document.body;
// used(): the game whose Tagesrätsel was started today, "" while it is still open; stamp() changes when that or the date does
const on=()=>ls.get("dk-demo")==="1",today=()=>{const d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate()},used=()=>{const[d,g]=(ls.get("dk-dg")||"").split(":");return d===today()&&g||""},stamp=()=>today()+":"+used();
const LOCK='<svg class="dmk" viewBox="0 0 46 63" aria-hidden="true"><path d="M11.700 32V15.100a11.300 11.300 0 0 1 22.700 0V20.600" fill="none" stroke="currentColor" stroke-width="4.800" stroke-linecap="round"/><path fill-rule="evenodd" fill="currentColor" d="M8 30.200H38a6 6 0 0 1 6 6V56a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6V36.200a6 6 0 0 1 6-6ZM23 40a3.700 3.700 0 0 0-1.700 7L20.300 52.500H25.700L24.700 47A3.700 3.700 0 0 0 23 40Z"/></svg>';
const OK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.500l4.600 4.600L19 7.500"/></svg>';
const el=(tag,id,html)=>{const e=document.createElement(tag);e.id=id;e.innerHTML=html;e.hidden=true;return e};
// Games, variants, sizes: einbauen.py counts them for the start page, which notes them for the games. A game that finds none shows none, never an old number.
const NUM=NUM_||(ls.get("dk-num")||"").split(",").filter(Boolean);if(NUM_)ls.set("dk-num",NUM.join());
const v=el("button","dmv",LOCK+'<span><span class="dmn"><span>'+$t("Voll<i>version</i> freischalten")+'</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></span>'+(NUM.length===3?"<small>"+$t("<b>{a}</b> Spiele<u></u><b>{b}</b> Spielvarianten<u></u><b>∞</b> Rätselbücher",{a:NUM[0],b:NUM[1]})+"</small>":"")+'</span>');
const h=el("div","dmh",LOCK+'<div role="status"><b></b><span></span></div>');
const list=L=>"<ul>"+L.map(t=>"<li>"+OK+"<span>"+t+"</span></li>").join("")+"</ul>";
const GEN=LOCK+'<h2 id="dmq">'+$t("Voll<i>version</i>")+"</h2>"+(NUM.length===3?'<div class="dmz"><div><b>'+NUM[0]+"</b>"+$t("Spiele")+"</div><div><b>"+NUM[1]+"</b>"+$t("Spielvarianten")+"</div><div><b>∞</b>"+$t("Rätselbücher")+"</div></div>":"")+list([$t("Unbegrenzt Rätsel in der App spielen"),$t("Beliebig viele Rätselbücher drucken"),$t("Alle Größen, von Klein bis Mega"),$t("Einmal zahlen, kein Abo"),$t("Keine Werbung, kein Konto")]);
// After a tap on a lock: small what was tapped, large that the full version unlocks everything (Jo, 2026-12-28)
const ALL=list([...(NUM.length===3?[$t("Alle <b>{n} Spiele</b>",{n:NUM[0]}),$t("Alle <b>{n} Spielvarianten</b>",{n:NUM[1]})]:[]),$t("Alle <b>Größen</b>, von Klein bis Mega"),$t("Beliebig viele <b>Rätselbücher</b>")]);
const s=el("div","dms",'<div class="dms" role="dialog" aria-modal="true" aria-labelledby="dmq"><div class="dmo"></div><button class="dmy"></button><p class="dme">'+$t("Einmal zahlen. Kein Abo, keine Werbung.")+"</p><p>"+$t("Nur zum Ausprobieren, es wird nichts gekauft.")+'</p><div class="dmf"><button class="dml">'+$t("Vielleicht später")+'</button><button class="dmr">'+$t("Kauf wiederherstellen")+"</button></div></div>");
host().append(h,s);H.style.setProperty("--dm1",JSON.stringify($t("Heute gratis")));H.style.setProperty("--dm2",JSON.stringify($t("Morgen wieder")));
const CAL='<svg class="dmc" viewBox="0 0 26 26" aria-hidden="true"><path fill="#f4efe2" d="M1 7h24v12.500a5.500 5.500 0 0 1-5.500 5.500h-13A5.500 5.500 0 0 1 1 19.500Z"/><path fill="var(--dmm)" d="M1 8.500V6.500A5.500 5.500 0 0 1 6.500 1h13A5.500 5.500 0 0 1 25 6.500V8.500Z"/><text x="13" y="21" text-anchor="middle" font-family="Geist,-apple-system,sans-serif" font-weight="700" font-size="12.500" fill="#1b1c1e">'+new Date().getDate()+"</text></svg>";
let tm=0;h.onclick=()=>{h.hidden=true};const say=(b,t,ic)=>{h.firstElementChild.outerHTML=ic||LOCK;const k=document.querySelector(".kopf"),y=k?k.getBoundingClientRect().bottom:0;h.style.top=y>0?y+12+"px":"";h.querySelector("b").textContent=b;h.querySelector("span").textContent=t;h.hidden=false;clearTimeout(tm);tm=setTimeout(()=>h.hidden=true,5000)};
// w: {p: picture, q: the question with the name of what was tapped}; without it the general window of "Vollversion freischalten"
const buy=w=>{s.firstElementChild.classList.toggle("dmw",!!w);s.querySelector(".dmo").innerHTML=w?(w.p||LOCK)+'<p class="dmj">'+w.q+'</p><h2 id="dmq">'+$t("Die Voll<i>version</i> schaltet alles frei")+"</h2>"+ALL:GEN;
  s.querySelector(".dmy").textContent=w?$t("Alles freischalten · 4,99 €"):$t("Freischalten für 4,99 €");h.hidden=true;s.hidden=false;s.firstElementChild.scrollTop=0;s.querySelector(".dmy").focus({preventScroll:true})},shut=()=>{s.hidden=true};
v.onclick=()=>buy();s.onclick=e=>{if(e.target===s)shut()};s.querySelector(".dml").onclick=shut;
s.querySelector(".dmr").onclick=()=>{shut();say($t("Noch kein Kauf vorhanden"),$t("Das geht erst in der App aus dem Store."))};
s.querySelector(".dmy").onclick=()=>{ls.set("dk-demo","0");shut();ui();say($t("Die Vollversion ist frei"),$t("Zurück zur Demoversion: in den Einstellungen ganz unten."))};
addEventListener("keydown",e=>{if(e.key==="Escape"&&!s.hidden){shut();e.stopImmediatePropagation()}},true);
let ui=()=>{};const look=()=>{const o=on();H.classList.toggle("dm-on",o);H.classList.toggle("dm-day",o&&(!used()||used()===CUR));v.hidden=!o;if(!o)h.hidden=true};
if(CUR!=="start"){
  // The choice of the game: cfg everywhere, in Wordle and Shiki cfgMd and N. W = their key prefix and the longest free length
  const W={wordle:["wq-",4],shiki:["sh-",6]}[CUR],D=W?"tag":"daily",md=()=>W?cfgMd:cfg.md,free=m=>m==="classic"||m===D&&(!used()||used()===CUR);
  // Takes back what the demo doesn't include, e.g. chosen earlier in the full version
  const fix=()=>{look();tag();H.classList.toggle("dm-tag",!!W&&md()==="tag");if(!on())return false;let c=false;
    if(!free(md())){c=true;if(W){cfgMd="classic";ls.set(W[0]+"md",cfgMd)}else cfg.md="classic"}
    if(W){if(md()!=="tag"&&N>W[1]){c=true;N=W[1];ls.set(W[0]+"len",N)}}
    else if(md()==="classic"&&(cfg.sz!=="klein"||cfg.auto===false)){c=true;cfg.sz="klein";if(cfg.cnt){cfg.cnt=Object.assign({},SZ.klein.cnt);cfg.auto=true}}
    if(c&&!W)saveCfg();H.classList.toggle("dm-tag",!!W&&md()==="tag");return c};
  const draw=()=>{if($("start").hidden)return;if(W)showStart();else{cfgUI();if(typeof showDemo==="function")showDemo()}fitStart()};
  ui=()=>{fix();draw()};
  // Below the start buttons: the free Tagesrätsel and the full version side by side in one line
  const t=el("button","dmd",""),pair=document.createElement("div");pair.id="dmr";$("two").after(pair);pair.append(t,v);
  // Two lines of about the same length in every language; Japanese has no spaces and breaks after the gold part
  {const s=v.querySelector(".dmn>span"),w=s.innerHTML.split(s.innerHTML.includes(" ")?" ":/(?<=<\/i>)/),n=x=>x.join(" ").replace(/<.*?>/g,"").length;let k=1;for(let i=2;i<w.length;i++)if(Math.max(n(w.slice(0,i)),n(w.slice(i)))<=Math.max(n(w.slice(0,k)),n(w.slice(k))))k=i;s.innerHTML=w.slice(0,k).join(" ")+(s.innerHTML.includes(" ")?" ":"")+"<br>"+w.slice(k).join(" ")}
  const tag=()=>{const o=on(),f=free(D);pair.hidden=!o;t.hidden=!o;t.classList.toggle("off",!f);t.innerHTML=CAL+"<span>"+MD[D].n+"<br><i>"+(f?$t("Heute gratis"):$t("Morgen wieder"))+"</i></span>"};
  t.onclick=()=>{if(!free(D))return buy(type(D));if(md()===D)return;if(W){cfgMd=D;ls.set(W[0]+"md",D)}else{cfg.md=D;saveCfg()}fix();draw()};
  // Pictures of the offer. A type: its small picture from the list, large, between two others; a size: all sizes side by side; Wordle: the word with the letters that are locked
  const play=n=>$t("Du möchtest <b>{n}</b> spielen?",{n});
  const type=m=>{if(!document.querySelector("#mdl .mo")){mdOpen();mdClose()}const a=[...document.querySelectorAll("#mdl .mo")],pic=o=>'<span class="mo">'+o.lastElementChild.outerHTML+"</span>",L=a.filter(o=>o.dataset.m!=="classic"&&o.dataset.m!==D||o.dataset.m===m),i=L.findIndex(o=>o.dataset.m===m),c=(k,d)=>'<div class="'+k+'">'+pic(L[(i+d+L.length)%L.length])+"</div>";
    return{p:i<0?"":'<div class="dmp" aria-hidden="true">'+c("l",-1)+c("r",1)+c("m",0)+"</div>",q:m===D?$t("Dein Tagesrätsel für heute war in <b>{spiel}</b>. Morgen gibt es ein neues.",{spiel:DKN.n(used())}):play(MD[m].n)}};
  const size=k=>{const T=[...document.querySelectorAll("#szs .len")].map(b=>(/(\d+)\D(\d+)/.exec(b.textContent)||[]).slice(1).map(Number)),dim=T.every(t=>t.length===2),F=SZK.map((_,i)=>dim?T[i]:[i+3,i+3]),u=94/Math.max(...F.map(f=>f[1]));
    return{p:'<div class="dmg" aria-hidden="true">'+SZK.map((z,j)=>{const[a,b]=F[j],W=a*u,Y=b*u;let d="";for(let i=1;i<a;i++)d+="M"+i*u+" 0V"+Y;for(let i=1;i<b;i++)d+="M0 "+i*u+"H"+W;
      return'<div class="'+(z===k?"on":"")+'"><svg width="'+(W+3)+'" height="'+(Y+3)+'" viewBox="-1.5 -1.5 '+(W+3)+" "+(Y+3)+'" fill="none" stroke="currentColor"><path d="'+d+'" stroke-width=".7" opacity=".6"/><rect width="'+W+'" height="'+Y+'" rx="4.500" stroke-width="'+(z===k?2.5:1.5)+'"'+(z===k?' fill="currentColor" fill-opacity=".16"':"")+"/></svg>"+SZ[z].n+"</div>"}).join("")+"</div>",q:$t("Du möchtest <b>{n}</b> spielen?##Größe",{n:SZ[k].n})}};
  const word=n=>({p:'<div class="dmx" aria-hidden="true">'+"<i></i>".repeat(W[1])+"<b></b>".repeat(n-W[1])+"</div>",q:CUR==="shiki"?$t("Du möchtest Gleichungen mit <b>{n} Zeichen</b> suchen?",{n}):$t("Du möchtest Wörter mit <b>{n} Buchstaben</b> raten?",{n})});
  const fleet=()=>({p:'<div class="dmp" aria-hidden="true"><div class="m">'+$("flb").querySelector("svg").outerHTML+"</div></div>",q:$t("Du möchtest mit <b>eigener Flotte</b> spielen?")});
  // Taps on a lock never reach the game
  document.addEventListener("click",e=>{if(!on()||!e.target.closest)return;const b=e.target.closest("#szs .len,#lens .len,#mdl .mo,#flb");if(!b)return;let w=null;
    if(b.id==="flb")w=fleet();else if(b.dataset.m){if(!free(b.dataset.m))w=type(b.dataset.m)}
    else if(b.dataset.s){if(b.dataset.s!=="klein")w=size(b.dataset.s)}else if(md()!=="tag"&&+b.textContent>W[1])w=word(+b.textContent);
    if(w){e.preventDefault();e.stopImmediatePropagation();buy(w)}},true);
  document.addEventListener("click",e=>{if(on()&&e.target.closest&&e.target.closest("#mdl .mo")&&fix())draw()});
  // Every other way to a new puzzle (end of a game, after a continued one) keeps to the demo too
  const n0=newGame;newGame=function(){fix();if(on()&&md()===D&&!used())ls.set("dk-dg",today()+":"+CUR);return n0.apply(this,arguments)};
  if(typeof newDuel==="function"){const d0=newDuel;newDuel=function(){if(on()){buy(type("duel"));return}return d0.apply(this,arguments)}}
  ui();const o0=on();addEventListener("pageshow",e=>{if(e.persisted&&on()!==o0)location.reload()});
  // Midnight brings a new Tagesrätsel
  let k=stamp();document.addEventListener("visibilitychange",()=>{if(!document.hidden&&on()&&stamp()!==k){k=stamp();ui()}});
}
// Once a day on the start page, as long as the Tagesrätsel is still open
const hint=()=>{if(!on()||used()||ls.get("dk-dh")===today())return;ls.set("dk-dh",today());say($t("Dein Tagesrätsel ist da"),$t("Gratis, in einem Spiel deiner Wahl"),CAL)};
return{on,stamp,v,look,hint,set ui(f){ui=f}}})();
// ---- End of the demo version ----
