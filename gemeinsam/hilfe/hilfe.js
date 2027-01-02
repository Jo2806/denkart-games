// ---- Help (Jo, 2026-12-26): from gemeinsam/hilfe/, put in by einbauen.py. Do not change it here ----
// HELP.open(d) shows the help. What belongs to the game is in d (helpData() of the game):
// now: HELP.now() = {cur: the variant now chosen or played (of the day in the daily puzzle), day: true if it is the daily puzzle},
// goal: [sentence that says it all, ...rules, when it is done], ex: solved example of Klassisch,
// vp(k): small picture, vr(k): rule, vx(k): larger example (html, only drawn when opened), vm: {k: {t: more text, film}} where a variant is played in another way,
// same: vx is only vp enlarged, so the box of the current variant shows it once,
// how: the controls in one sentence, ops: controls [{ic, n: name, s: one sentence, film}], zb: board for the film on zooming, signs: [[icon, text]],
// keys: [[icon, text]] (Zurück stands in front and Pause at the end by themselves, undo: other text for Zurück, 0: the game has no such key), lv: texts of the three levels (or lvr: [[icon, text]] with the heading lvh), lvx: more on the levels, end: last line
// tips: [how to solve it, 3 or 4 tips for the basic rules, each "<b>In short:</b> one or two sentences"], always the last section (Jo, 2027-01-02)
// at: [size, level] as the player reads them, only for games without cfg.sz, cfg.lv, gSz, gLv and LV (for "Fehler oder Wunsch melden")
// film: {keys: [html of the keys below the board], kc: "o" chosen key with a gold frame, "w" keys with words, w: width, st: steps}; step: {b: board (kept from the step before if missing), t: text,
//   p: [x,y] finger on the board, 0 to 1 (two fingers: [x,y,x2,y2]), k: finger on this key, m: "tap" (default), "down", "drag", "hold", on: [keys lit up], z: enlarged}
const HELP=(()=>{
  const chev='<svg class="cv" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
    arr=d=>'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(d<0?"M15 5l-7 7 7 7":"M9 5l7 7-7 7")+'"/></svg>',
    still=()=>matchMedia("(prefers-reduced-motion:reduce)").matches;
  const row=k=>([ic,t])=>'<div class="hf-r"><div class="ic'+(k?" k":"")+'">'+ic+"</div><div>"+t+"</div></div>";
  let run=null;
  const stop=()=>{if(run)run.off();run=null};
  // Plays a film in el, again and again; the arrows go step by step and end the automatic run
  function film(el,f){stop();const S=[];let b="";for(const s of f.st){b=s.b||b;S.push(Object.assign({},s,{b}))}
    el.innerHTML='<div class="hf-st"><div class="hf-vp"'+(f.w?' style="--fw:'+f.w+'px"':"")+'><div class="hf-b"></div>'+(f.keys?'<div class="hf-ks'+(f.kc?" "+f.kc:"")+'">'+f.keys.map(k=>"<span>"+k+"</span>").join("")+"</div>":"")+'<i class="hf-fg"></i><i class="hf-fg"></i></div><p class="hf-cp" aria-live="polite"></p><div class="hf-nv"><button data-hf="-1" aria-label="'+$t("Schritt zurück")+'">'+arr(-1)+'</button><div class="hf-dt">'+S.map(()=>"<i></i>").join("")+'</div><button data-hf="1" aria-label="'+$t("Nächster Schritt")+'">'+arr(1)+"</button></div></div>";
    const q=s=>el.querySelector(s),bd=q(".hf-b"),vp=q(".hf-vp"),cp=q(".hf-cp"),F=el.querySelectorAll(".hf-fg"),K=[...el.querySelectorAll(".hf-ks span")],T=new Set();let i=-1,auto=!still();
    if(!S.some(s=>s.z))vp.classList.add("open");
    // The text keeps the height of the longest step, so nothing below it moves
    let h=0;for(const s of S){cp.innerHTML=s.t;h=Math.max(h,cp.offsetHeight)}cp.style.minHeight=h+"px";
    const at=(ms,fn)=>{const t=setTimeout(()=>{T.delete(t);fn()},ms);T.add(t)};
    const draw=s=>{if(bd.dataset.n!==s.b){bd.innerHTML=s.b;bd.dataset.n=s.b}bd.style.transform=s.z?"scale("+s.z+")":"";K.forEach((k,j)=>k.classList.toggle("on",!!s.on&&s.on.includes(j)))};
    const move=(e,x,y)=>{e.style.transform="translate("+x+"px,"+y+"px)"};
    function go(n){if(!el.isConnected||el.closest("[hidden]"))return stop();T.forEach(clearTimeout);T.clear();i=(n+S.length)%S.length;const s=S[i],a=S[i-1];cp.innerHTML=s.t;el.querySelectorAll(".hf-dt i").forEach((d,j)=>d.classList.toggle("on",j===i));
      const P=s.k!=null?[K[s.k].offsetLeft+K[s.k].offsetWidth/2,K[s.k].offsetTop+K[s.k].offsetHeight/2]:s.p?s.p.map((v,j)=>v*(j%2?bd.offsetHeight:bd.offsetWidth)):[],drag=s.m==="drag";
      if(a)draw(a);
      F.forEach((e,j)=>{const on=P.length>j*2,was=e.classList.contains("vis");if(!was&&on){e.style.transition="none";const w=vp.offsetWidth;move(e,drag||j||s.z?P[j*2]:w*.86,drag||j||s.z?P[j*2+1]:vp.offsetHeight*.96);e.offsetWidth;e.style.transition=""}
        e.classList.toggle("vis",on);e.classList.toggle("dn",on&&drag);e.classList.remove("hold");if(on)move(e,P[j*2],P[j*2+1])});
      at(P.length&&!still()?drag?380:650:0,()=>{draw(s);F.forEach((e,j)=>{if(P.length<=j*2)return;e.classList.add("dn");if(s.m==="hold")e.classList.add("hold")});if(P.length&&(!s.m||s.m==="tap"))at(420,()=>F.forEach(e=>e.classList.remove("dn")))});
      if(auto)at(Math.max(2300,1300+42*cp.textContent.length)+(i===S.length-1?1400:0),()=>go(i+1))}
    q(".hf-nv").onclick=e=>{const b=e.target.closest("button");if(!b)return;auto=false;go(i+ +b.dataset.hf)};
    run={off(){T.forEach(clearTimeout);T.clear()}};draw(S[0]);go(0)}
  // Films every game needs in the same way
  const zoom=b=>({st:[{b,t:$t("Setze zwei Finger auf das Spielfeld.")},{b,p:[.4,.5,.6,.5],m:"down",t:$t("Lege sie nebeneinander.")},{b,p:[.14,.5,.86,.5],m:"drag",z:1.9,t:$t("Ziehe sie auseinander. Das Spielfeld wird größer.")},{b,p:[.4,.5,.6,.5],m:"drag",t:$t("Ziehe sie zusammen. Du siehst wieder alles. Abschalten kannst du das in den Einstellungen auf der Startseite.")}]});
  const zic='<svg viewBox="0 0 34 34" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14L29 5M22 5h7v7M14 20L5 29M12 29H5v-7"/></svg>';
  // The variant the help starts with: on the start screen the chosen one, in a game the one being played
  const now=()=>{const s=!$("start").hidden,a=s?cfg.md:P&&P.day?"daily":gMd;return{day:a==="daily",cur:a==="daily"?s?dType(dKey()):gMd:a}},
    gold=()=>document.documentElement.classList.contains("hc")?$t("gelb"):$t("gold");
  // Size and level for a report; the daily puzzle has them only once it is open
  const at=(d,day)=>{const s=!$("start").hidden;if(s&&day)return[];const[z,l]=d.at||(s?[SZ[cfg.sz].n,LV[cfg.lv]]:[SZ[gSz].n,LV[gLv]]);return[SX.szT+": "+z,l?SX.lvT+": "+l:""]};
  const END=$t("Jedes Rätsel hat genau eine Lösung. Du findest sie immer ohne Raten."),safe=f=>{try{return f()||""}catch(e){console.error(e);return""}};
  function open(d){const mo=$("mo")||$("hm"),m=$("mb")||mo.firstElementChild,all=MDK,nl=$t("Hier gelten nur die Grundregeln."),{cur,day}=d.now||now();stop();mo.hidden=false;
    if(d.zb)d.ops.push({ic:zic,n:$t("Vergrößern"),s:$t("Mit zwei Fingern, in Groß und Mega"),film:zoom(d.zb)});
    const keys=[...(d.undo===0?[]:[[IC("undo",24),"<b>"+$t("Zurück##Taste")+"</b> "+(d.undo||$t("nimmt den letzten Zug zurück."))]]),...d.keys,[IC("pause",24),$t("<b>Pause:</b> Tippe oben rechts auf die Uhr. Die Zeit hält an. Dort kannst du das Spiel auch abbrechen. Nach 10 Minuten ohne Eingabe pausiert das Spiel von selbst.")]];m.className="hbox hf";m.scrollTop=0;
    const head=(n,s,ic,at,p)=>'<button class="hf-hd" aria-expanded="false" '+at+'>'+(ic?'<div class="ic'+(p?" p":"")+'">'+ic+"</div>":"")+"<span><b>"+n+"</b>"+s+"</span>"+chev+'</button><div class="hf-bd" hidden></div>',
      // What a variant has beyond its rule: larger example, text, moving picture
      more=(k,b)=>{const x=k==="classic"||b&&d.same?"":safe(()=>d.vx(k)),e=d.vm&&d.vm[k]||{};return(x?'<div class="hf-ex">'+x+"</div>":"")+(e.t?"<p>"+e.t+"</p>":"")+(e.film?'<div class="hf-fl"></div>':"")},
      box=(k,s,x)=>'<div class="hf-v"><div class="mi">'+safe(()=>d.vp(k))+"</div><div><small>"+s+"</small><b>"+MD[k].n+"</b><p>"+(d.vr(k)||nl)+"</p></div>"+(x&&more(k,1)?'<div class="hf-vx hf-cu">'+more(k,1)+"</div>":"")+"</div>",
      own=day?"daily":cur,[g,...rs]=d.goal;
    m.innerHTML='<div class="hh"><h2>'+$t("Anleitung")+'</h2><button class="hx" aria-label="'+$t("Schließen")+'">✕</button></div><div class="hf-sc"><h3>'+$t("Ziel")+'</h3><p class="hf-g">'+g+'</p><ul class="hf-gl">'+rs.map(r=>"<li>"+r+"</li>").join("")+'</ul><div class="hf-ex">'+d.ex+"</div><h3>"+$t("Spielvarianten")+"</h3>"+
      (day?box("daily",$t("Gewählt"),0)+box(cur,$t("Heute"),1):box(cur,$t("Gewählt"),1))+
      '<div class="hf-ls hf-al">'+head($t("Alle {n} Spielvarianten",{n:all.length}),$t("Zum Nachlesen aufklappen"),"",'data-hf="all"')+'</div><h3>'+$t("Bedienung")+'</h3><p>'+d.how+'</p><p class="hf-q">'+$t("Tippe auf eine Zeile, dann siehst du, wie es geht.")+'</p><div class="hf-ls">'+d.ops.map((o,i)=>'<div class="hf-it">'+head(o.n,o.s,o.ic,'data-hf="'+i+'"')+"</div>").join("")+
      "</div><h3>"+$t("Auf dem Spielfeld")+"</h3>"+d.signs.map(row()).join("")+"<h3>"+$t("Tasten")+"</h3>"+keys.map(row(1)).join("")+"<h3>"+(d.lvh||$t("Schwierigkeit"))+"</h3>"+(d.lvr||["leicht","mittel","schwer"].map((l,i)=>[dia(l,22),"<b>"+[$t("Leicht"),$t("Mittel"),$t("Schwer")][i]+":</b> "+d.lv[i]])).map(row()).join("")+(d.lvx?"<p>"+d.lvx+"</p>":"")+'<p class="hf-q">'+(d.end||END)+'</p>'+(d.tips?"<h3>"+$t("Tipps zum Lösen")+'</h3><ul class="hf-gl">'+d.tips.map(r=>"<li>"+r+"</li>").join("")+'</ul><p class="hf-q">'+$t("Die Tipps gehen von den Grundregeln aus. In manchen Spielvarianten gilt etwas anderes.")+"</p>":"")+DKN.also()+'<button class="mld-h">'+$t("Fehler oder Wunsch melden")+MLD.ch+'</button></div><div class="hf-ft"><button class="main" id="hpok">'+$t("Los geht’s")+'</button></div>';
    const sc=m.querySelector(".hf-sc"),cu=m.querySelector(".hf-cu .hf-fl"),mine=()=>{if(cu)film(cu,d.vm[cur].film)};mine();
    m.querySelector(".mld-h").onclick=()=>MLD.open({v:day?[MD.daily.n,MD[cur].n,...at(d,1)]:[MD[cur].n,...at(d)]});
    const shut=b=>{b.setAttribute("aria-expanded","false");b.nextSibling.hidden=true;b.nextSibling.innerHTML=""};
    sc.onclick=e=>{const b=e.target.closest(".hf-hd");if(!b)return;const was=b.getAttribute("aria-expanded")==="true",k=b.dataset.hf,all=k==="all",y=b.getBoundingClientRect().top,c=b.nextSibling;
      // Only one row is open at a time; the list of the variants stays open around its rows
      m.querySelectorAll('.hf-hd[aria-expanded="true"]').forEach(x=>{if(x===b||!x.nextSibling.contains(b))shut(x)});let played=false;
      if(!was){b.setAttribute("aria-expanded","true");c.hidden=false;
        if(all){c.style.padding=0;c.innerHTML=GRP.map(([h,q])=>'<div class="hf-gp">'+h+"</div>"+q.map(v=>'<div class="hf-it">'+head(MD[v].n+(v===own||v===cur?"<em>"+(v===own?$t("gewählt"):$t("heute"))+"</em>":""),MD[v].d,safe(()=>d.vp(v)),'data-hf="v-'+v+'"',1)+"</div>").join("")).join("")}
        else if(k.startsWith("v-")){const v=k.slice(2);c.innerHTML='<div class="hf-vx"><p class="hf-l">'+(d.vr(v)||nl)+"</p>"+(v==="daily"?"":more(v))+"</div>";const f=c.querySelector(".hf-fl");if(f){film(f,d.vm[v].film);played=true}}
        else{film(c,d.ops[k].film);played=true}}
      if(!played)mine();
      // The tapped line stays under the finger; what it opens comes into view as a whole
      const z=sc.getBoundingClientRect().height/sc.offsetHeight||1;sc.scrollTop+=(b.getBoundingClientRect().top-y)/z;if(was||all)return;
      const S=sc.getBoundingClientRect(),o=Math.min(c.getBoundingClientRect().bottom-S.bottom+10*z,b.getBoundingClientRect().top-S.top-6*z)/z;if(o>0)sc.scrollBy({top:o,behavior:still()?"auto":"smooth"})}}
  return{open,stop,zoom,zic,now,gold}})();
// ---- End of the help ----
