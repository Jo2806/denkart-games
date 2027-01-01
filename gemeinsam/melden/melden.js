// ---- Report a bug or a wish (Jo, 2026-12-27): from gemeinsam/melden/, put in by einbauen.py. Do not change it here ----
// MLD.open({v: [variant, size, level], ver: version of the app; without it the one the start page noted (dk-ver)}).
// Nothing is sent by the app: it opens the player's own mail program with the finished mail
const MLD=(()=>{
  const CUR="CUR_"; // folder of the game, empty on the start page; einbauen.py puts it in
  const TO="feedback@example.com"; // PLACEHOLDER, the only place of the address. Jo: a real one must stand here before the app goes on sale
  const GS=["sudoku","kakuro","kazu","skyline","michi","to","gattai","kakurasu","bruecken","slitherlink","tsunagi","senro","schiffe","hanjie","akari","tentai","denki","kagami","meirei","paketto","bitto","wordle","shiki","keiro","suiso","kaiten","karamari","takuzu","boheki","kanjo","naname","fusen","damu","jishaku","kuruma","zurasu","suido","mizu"];
  const ch='<svg viewBox="0 0 9 15" width="9" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 1.5l6 6-6 6"/></svg>';
  const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},put=(k,v)=>{try{v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}};
  const PH={f:$t("Was ist passiert? Was hast du davor getippt?"),w:$t("Was wünschst du dir? Was stört dich?")},AND=/Android/i.test(navigator.userAgent);
  let el,ctx={},kind="f",txt="",game="",info=true,back=null,skip=false;
  function dev(){const n=navigator,u=n.userAgent,pad=/iPad/.test(u)||n.platform==="MacIntel"&&n.maxTouchPoints>1,m=/Version\/(\d+)/.exec(u),a=/Android (\d+)/.exec(u);
    return(pad?"iPad":/iPhone/.test(u)?"iPhone":a?"Android "+a[1]:$t("Computer"))+((pad||/iPhone/.test(u))&&m?", iOS "+m[1]:"")+", "+innerWidth+"×"+innerHeight}
  function facts(){const th=get("dk-th"),hc=th==="contrast",t=hc?"kontrast":get("dk-thm")||"anthrazit",lt=hc?get("dk-hcd")!=="1":th==="light",a=game&&game===CUR&&ctx.v?[ctx.v.filter(Boolean).join(", ")]:[];
    const n=t[0].toUpperCase()+t.slice(1);return a.concat($t("Version {v}",{v:ctx.ver||get("dk-ver")||APP_VER}),dev(),lt?$t("Theme {t}, hell",{t:n}):$t("Theme {t}, dunkel",{t:n}))}
  const name=()=>game?DKN.n(game):$t("Allgemein");
  const mail=()=>({to:TO,s:kind==="f"?$t("Logitopia: Fehler ({g})",{g:name()}):$t("Logitopia: Wunsch ({g})",{g:name()}),b:txt.trim()+(info?"\n\n---\n"+$t("Betrifft: {g}",{g:name()})+"\n"+facts().join("\n"):"")});
  const keep=()=>put("dk-mld",txt.trim()?JSON.stringify({kind,txt,game}):null);
  const q=s=>el.querySelector(s);
  function form(){
    el.firstChild.innerHTML='<div class="mf-h"><h2>'+$t("Fehler oder Wunsch melden")+'</h2><button class="mf-x" aria-label="'+$t("Schließen")+'">✕</button></div><div class="mf-s" role="group" aria-label="'+$t("Art##Melden")+'"><button data-k="f">'+$t("Fehler##Melden")+'</button><button data-k="w">'+$t("Wunsch")+'</button></div><textarea maxlength="1500" aria-label="'+$t("Deine Nachricht")+'"></textarea><p class="mf-e" role="alert" hidden>'+$t("Schreib bitte zuerst ein paar Worte.")+'</p><div class="mf-l"><label class="mf-r"><span>'+$t("Betrifft")+'</span><select aria-label="'+$t("Betrifft")+'"><option value="">'+$t("Allgemein")+'</option>'+GS.map(g=>'<option value="'+g+'">'+DKN.n(g)+"</option>").join("")+'</select><em></em>'+ch+'</label><button class="mf-r" role="switch"><span>'+$t("Technische Angaben mitschicken")+'<small></small></span><i class="mf-k"></i></button></div><button class="mf-g">'+$t("E-Mail öffnen")+'</button><p class="mf-n">'+$t("Du siehst die fertige E-Mail in deinem Mailprogramm und schickst sie dort selbst ab.")+'</p>';
    q("textarea").value=txt;q("select").value=game;q(".mf-x").onclick=shut;
    q("textarea").oninput=e=>{txt=e.target.value;q(".mf-e").hidden=true;keep()};
    q("select").onchange=e=>{game=e.target.value;keep();ui()};
    q(".mf-s").onclick=e=>{const b=e.target.closest("button");if(b){kind=b.dataset.k;keep();ui()}};
    q("[role=switch]").onclick=()=>{info=!info;ui()};
    q(".mf-g").onclick=()=>{if(!txt.trim()){q(".mf-e").hidden=false;q("textarea").focus();return}send();after()};ui()}
  function ui(){el.querySelectorAll("[data-k]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.k===kind));q("textarea").placeholder=PH[kind];q("em").textContent=name();q("[role=switch]").setAttribute("aria-checked",info);q(".mf-r small").textContent=facts().join(" · ").replace(/-/g,"\u2011")}
  function send(){const m=mail();location.href="mailto:"+m.to+"?subject="+encodeURIComponent(m.s)+"&body="+encodeURIComponent(m.b.replace(/\n/g,"\r\n"))}
  // The app can't know whether the mail was sent, so it asks and keeps the text until then
  function after(){
    el.firstChild.innerHTML='<div class="mf-h"><h2>'+$t("Hast du die E-Mail abgeschickt?")+'</h2><button class="mf-x" aria-label="'+$t("Schließen")+'">✕</button></div><p class="mf-q">'+$t("Dann ist alles erledigt. Danke, das hilft uns, die Spiele besser zu machen!")+'</p><button class="mf-g">'+$t("Ja, fertig")+'</button><button class="mf-g2" data-a="z">'+$t("Zurück zum Text")+'</button><button class="mf-g2" data-a="c">'+$t("Text kopieren")+'</button><p class="mf-n">'+$t("Ohne Mailprogramm: Text kopieren und senden an {a}",{a:"<br><b>"+TO+"</b>"})+"</p>";
    q(".mf-x").onclick=shut;q(".mf-g").onclick=()=>{txt="";keep();shut()};el.firstChild.focus({preventScroll:true});q("[data-a=z]").onclick=form;
    q("[data-a=c]").onclick=async e=>{const b=e.currentTarget,t=mail().b;let ok=true;try{await navigator.clipboard.writeText(t)}catch(x){const a=document.createElement("textarea");a.value=t;el.append(a);a.select();try{ok=document.execCommand("copy")}catch(y){ok=false}a.remove()}b.textContent=ok?$t("Kopiert ✓"):$t("Kopieren geht hier nicht")}}
  // On Android the back key closes only this window: it has a history entry of its own, and this listener stands before those of the page
  addEventListener("popstate",e=>{if(skip){skip=false;e.stopImmediatePropagation()}else if(el&&!el.hidden){e.stopImmediatePropagation();shut(true)}});
  // No key reaches the page behind the window
  addEventListener("keydown",e=>{if(!el||el.hidden)return;e.stopImmediatePropagation();if(e.key==="Escape")shut()},true);
  function shut(key){if(key!==true&&AND&&history.state&&history.state.mld){skip=true;history.back()}el.hidden=true;if(back&&back.isConnected)back.focus({preventScroll:true})}
  return{ch,mail,open(c){ctx=c||{};back=document.activeElement;game=CUR;let d=null;try{d=JSON.parse(get("dk-mld"))}catch(e){}
      if(d&&d.txt){txt=d.txt;kind=d.kind;if(!CUR)game=d.game||""}
      if(!el){el=document.createElement("div");el.id="mld";el.setAttribute("role","dialog");el.setAttribute("aria-modal","true");el.setAttribute("aria-label",$t("Fehler oder Wunsch melden"));el.innerHTML='<div class="mf-b" tabindex="-1"></div>';(document.getElementById("r")||document.body).append(el)}
      el.hidden=false;form();el.firstChild.scrollTop=0;el.firstChild.focus({preventScroll:true});if(AND)history.pushState(Object.assign({},history.state,{mld:1}),"")}}})();
// ---- End of the report ----
