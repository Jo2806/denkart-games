// ---- Dialogs (Jo, 2026-12-29): from gemeinsam/dialoge/, put in by einbauen.py. Do not change it here ----
// "Spiel verlassen?" (#pzh), "Pause" (#pzp) and the result of a game. The game shows #pz itself (pzSet, pzHome); this draws what is in it.
// DLG.end(o) gives the html of the result for endOn(), DLG.open() makes it ready once it is on the page (#mb, in Wordle and Shiki #card).
// o: t the time (large), or w = words shown there instead; h another headline, a line above t, k hints used, s more for the small line, n lines below it,
//    m, z, r: high score list and place (0 = no entry), nw: false (daily puzzle), or its label; share: true (word of the day), pic: picture instead of the board, lost: no fireworks
const DLG=(()=>{const CUR="/*__SPIEL__*/",$=i=>document.getElementById(i),G="var(--gs-m)",GX="var(--gs-mx)",L="var(--gs-lq)",S="var(--bg)",T="var(--gs-bar)";
  const pic=(s,w=48)=>'<svg viewBox="0 0 64 64" width="'+w+'" height="'+w+'" aria-hidden="true">'+s+"</svg>";
  const grid=f=>'<rect x="7" y="7" width="46" height="46" rx="9" fill="'+S+'" stroke="'+L+'" stroke-width="1.6"/>'+[...f].map((v,i)=>'<rect x="'+(12+i%3*12.6)+'" y="'+(12+(i/3|0)*12.6)+'" width="10.8" height="10.8" rx="2.6" fill="'+(+v?G:L)+'" opacity="'+(+v?1:.55)+'"/>').join("");
  const badge=s=>'<circle cx="48" cy="48" r="14.5" fill="'+T+'"/><circle cx="48" cy="48" r="12.5" fill="'+G+'"/>'+s;
  // End the game and back to the start page: the board with the house of the button at the top left (Jo, 2026-12-30; no red in it, as calm as the other pictures)
  const house=pic(grid("110100000")+badge('<path transform="translate(48 47.6) scale(.62)" fill-rule="evenodd" d="M-1.900-11.200a2.900 2.900 0 013.800 0L10.900-3.300a3 3 0 011 2.300V8a3 3 0 01-3 3H-8.900a3 3 0 01-3-3V-1a3 3 0 011-2.300zM-3 11V4.200a1.400 1.400 0 011.400-1.400h3.200A1.400 1.400 0 013 4.200V11z" fill="'+GX+'"/>'));
  const PIC={pause:pic(grid("101110000")+badge('<path d="M44.6 43v10M51.400 43v10" stroke="'+GX+'" stroke-width="3.4" stroke-linecap="round"/>')),
    play:pic(grid("110111000")+badge('<path d="M45 42.5v11l8.5-5.500z" fill="'+GX+'" stroke="'+GX+'" stroke-width="2" stroke-linejoin="round"/>')),
    new:pic('<rect x="15" y="3" width="42" height="42" rx="9" fill="'+L+'" opacity=".6" transform="rotate(8 36 24)"/>'+grid("000000000")+'<path d="M48 33c1.5 9.5 4.5 12.5 14 14-9.5 1.5-12.5 4.5-14 14-1.500-9.500-4.500-12.500-14-14 9.500-1.500 12.500-4.500 14-14z" fill="'+G+'" stroke="'+T+'" stroke-width="2.4"/>'),
    share:pic(grid("110101011")+badge('<path d="M48 54V43M43.500 47l4.500-4.500 4.500 4.500" fill="none" stroke="'+GX+'" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>')),
    end:house,home:house};
  const X='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  // Pictures at the top
  // <cheer> also in the Challenge on the start page (gemeinsam/challenge/einbauen.py takes these lines)
  let id=0;const hero=(s,h,y)=>{const g="dlg"+id++;return'<svg viewBox="0 0 350 '+h+'" aria-hidden="true"><defs><radialGradient id="'+g+'"><stop offset="0" stop-color="'+G+'" stop-opacity=".34"/><stop offset="1" stop-color="'+G+'" stop-opacity="0"/></radialGradient></defs><rect width="350" height="'+h+'" fill="'+G+'" opacity=".07"/><circle cx="175" cy="'+y+'" r="120" fill="url(#'+g+')"/>'+s+"</svg>"};
  const board=(y,k,n,c)=>'<g transform="translate(175 '+y+") scale("+k+')"><rect x="-27" y="-27" width="54" height="54" rx="10" fill="'+S+'" stroke="'+c+'" stroke-width="2"/>'+[...Array(9)].map((_,i)=>'<rect x="'+(-21+i%3*14.6)+'" y="'+(-21+(i/3|0)*14.6)+'" width="12.6" height="12.6" rx="3" fill="'+(i<n?G:L)+'" opacity="'+(i<n?i%2?.8:1:.6)+'"/>').join("")+"</g>";
  // Calm fireworks: the same dots and colours as in fireworks() of the game. Each burst opens slowly, sinks and fades, again and again while the window is open (Jo, 2026-12-29; .dfw in dialoge.css)
  const burst=(cx,cy,sc,ci)=>{const C=!/\b(lt|hc)\b/.test(document.documentElement.className)?["#c9b17a","#e8d9a8","#6fa27c","#d4a94a","#f4f0e6"]:["#b38a2c","#d6b565","#4e9a5f","#c9a133","#8a6516"];let s="",q=ci*7919+17;const rn=()=>(q=q*16807%2147483647)/2147483647;
    for(let i=0;i<48;i++){const a=6.283*i/48+rn()*.2,v=70+rn()*140,d=.8+rn()*.7;let x=0,y=0,vx=Math.cos(a)*v,vy=Math.sin(a)*v;for(let t=0;t<30;t++){vx*=.985;vy=vy*.985+1.5;x+=vx/60;y+=vy/60}
      const l=1-.5/d;if(l>.05)s+='<circle cx="'+(x*sc).toFixed(1)+'" cy="'+(y*sc).toFixed(1)+'" r="1.8" fill="'+(rn()<.75?C[ci]:C[rn()*5|0])+'" opacity="'+l.toFixed(2)+'"/>'}return'<g transform="translate('+cx+" "+cy+')"><g class="dfw f'+ci+'">'+s+"</g></g>"};
  const cheerPic=(o)=>hero((o.lost?"":burst(104,44,.4,1)+burst(248,38,.44,0)+burst(312,82,.25,2)+burst(42,84,.25,3))+(o.pic?"":board(59,1.16,o.lost?4:9,G)),112,60);
  // </cheer>
  // The ring and the filled cells follow the progress of the game
  const ring=p=>{const c=2*Math.PI*40,C='<circle cx="175" cy="56" r="40" fill="none" stroke-width="6" stroke="';return hero(C+L+'"/>'+(p>0?C+G+'" stroke-linecap="round" stroke-dasharray="'+(c*p).toFixed(1)+" "+c.toFixed(1)+'" transform="rotate(-90 175 56)"/>':"")+board(56,.8,Math.round(p*9),L),112,56)};
  const clock=(t,p)=>{const x=95+160*p,l='" stroke-width="5" stroke-linecap="round"/>';return hero((t?'<text x="175" y="71" text-anchor="middle" font-size="50" font-weight="700" letter-spacing="-.8" fill="var(--gs-g)" font-family="Geist,system-ui,sans-serif" style="font-variant-numeric:tabular-nums">'+t+"</text>":'<path d="M164 38v30M186 38v30" stroke="var(--gs-g)" stroke-width="12" stroke-linecap="round"/>')+'<path d="M95 96H255" stroke="'+L+l+(p>0?'<path d="M95 96H'+x+'" stroke="'+G+l:"")+'<circle cx="'+x+'" cy="96" r="7" fill="'+S+'" stroke="'+G+'" stroke-width="3.5"/>',124,60)};
  const cup=n=>{const c="var(--bl-"+n+")";return'<svg viewBox="0 0 36 34" width="24" height="22.7" aria-hidden="true"><path d="M9 6H3.500c0 6 2.500 9.500 7 10M27 6h5.500c0 6-2.500 9.500-7 10" fill="none" stroke="'+c+'" stroke-width="2.600" stroke-linecap="round"/><path d="M8.500 2h19v9.500c0 7-4 11-9.500 11s-9.500-4-9.500-11z" fill="'+c+'"/><path d="M16 21h4v6h-4z" fill="'+c+'"/><rect x="10.500" y="26.500" width="15" height="5.500" rx="1.800" fill="'+c+'"/><text x="18" y="16.500" text-anchor="middle" font-size="13" font-weight="700" fill="var(--bl-'+n+'x)" font-family="Geist,system-ui,sans-serif">'+n+"</text></svg>"};
  // Head of the game screen: type, level and size, progress
  const head=()=>[...$("gsm").children].map(e=>e.textContent).filter(Boolean).join(" · "),part=()=>+getComputedStyle($("gsp")).getPropertyValue("--p")||0;
  const mode=()=>typeof gMd==="string"?gMd:"",daily=()=>CUR==="schiffe"?!!gameDaily:CUR==="wordle"||CUR==="shiki"?gMd==="tag":!!(P&&P.day);
  // Percent only where the line shows how much is solved; tries, commands, numbers used or the time say what they count
  const how=()=>{const c=$("gsc"),p=part();return/^(wordle|shiki|bitto|meirei|kazu)$/.test(CUR)||CUR==="schiffe"&&DU||!c.querySelector("b")?c.innerHTML:$t("<b>{n} %</b> gelöst",{n:Math.round(p*100)})};
  // A message of the last move must not lie on a window
  const hush=()=>{const t=$("toast");if(t)t.classList.remove("on")};
  function draw(){const z=$("pz");if(z.hidden)return;z.classList.remove("wait");const p=part(),c=$("tm")||$("clock"),t=c.querySelector("span"),w=how(),h=$t("Wieder {was}",{was:head()}),d=daily();
    $("pzhi").innerHTML=ring(p);$("pzpi").innerHTML=clock(t?t.textContent:"",p);$("pzhd").innerHTML=$("pzpd").innerHTML=w;
    if(own)$("pzpd").innerHTML=w+"<br>"+$t("{n} Minuten ohne Eingabe",{n:IDLE/6e4});
    for(const b of[$("pzw"),$("pzhw")]){b.hidden=d;b.querySelector("small").textContent=h}
    place()}
  // The board can be small or low: the window always stays whole on the screen
  function place(){for(const e of[$("pzh"),$("pzp")]){e.style.transform="";if(!e.offsetHeight)continue;const r=e.getBoundingClientRect(),q=r.height/e.offsetHeight||1,a=8,b=innerHeight-8,k=Math.min(1,(b-a)/r.height),h=r.height*k,m=(r.top+r.bottom)/2,y=Math.max(a+h/2,Math.min(b-h/2,m))-m;if(y||k<1)e.style.transform="translateY("+y/q+"px) scale("+k+")"}}
  // A new game with the settings of the one on the board
  function again(){if(CUR==="schiffe"){if(DU){cfg.md=DU.v3?"duel3":"duel";return newDuel()}cfg.md=gameDaily?"daily":gameMd;if(!gameDaily){cfg.sz=gameSz;cfg.diff=gameDiff;if(gameMd!=="secret"){const c={};for(let i=1;i<7;i++)c[i]=FL.filter(x=>x===i).length;cfg.cnt=c}cfg.size=Z}saveCfg()}
    else if(CUR==="wordle"||CUR==="shiki"){const k=CUR==="wordle"?"wq-":"sh-";cfgMd=gMd;ls.set(k+"md",gMd);ls.set(k+"len",N)}
    else{cfg.md=P.day?"daily":gMd;cfg.sz=gSz;cfg.lv=gLv;saveCfg()}
    newGame()}
  // From the pause: the board stays hidden while the new puzzle is made. If there is none, the window comes back
  let nt=0;function anew(){const z=$("pz");if(!pzAt||z.classList.contains("wait")||Date.now()-pzqT<400)return;$("pzh").hidden=true;z.classList.add("wait");again();clearInterval(nt);
    nt=setInterval(()=>{if(!z.hidden&&z.classList.contains("wait")){if(CUR!=="wordle"&&CUR!=="shiki"&&typeof busy!=="undefined"&&busy)return;draw()}clearInterval(nt)},400)}
  // "Pausieren" in the pause does the same as in "Spiel verlassen?" (Jo, 2026-12-31)
  $("pzs").onclick=()=>$("pzhp").click();
  $("pzw").onclick=$("pzhw").onclick=anew;$("pzhn").innerHTML=X;document.querySelectorAll("#pz [data-dp]").forEach(e=>{e.innerHTML=PIC[e.dataset.dp]});
  new MutationObserver(()=>{hush();draw()}).observe($("pz"),{attributes:true,attributeFilter:["hidden"]});new MutationObserver(place).observe($("pzh"),{attributes:true,attributeFilter:["hidden"]});addEventListener("resize",()=>{if(!$("pz").hidden)place()});draw();
  // Nothing touched for 10 minutes: the game pauses by itself and the window "Pause" stays (Jo, 2027-01-01). The clock goes back to the last touch, so the idle minutes do not count.
  // Also when the app was in the background or the phone locked: then it is checked on coming back, before anything else reacts (capture on window). Never in a Challenge (pzSet refuses, the clock is the same for everybody) nor in a Zeitrennen (its time just runs out)
  const IDLE=6e5;let la=Date.now(),own=false,mx="";
  function idle(){const n=Date.now();if(!pzRun()||pzAt||$(CUR==="wordle"||CUR==="shiki"?"game":"app").hidden||inCh()||mode()==="zeit"){la=n;return}
    if(n-la<IDLE)return;own=true;pzSet(true);if(!pzAt){own=false;return}pzAt=Math.max(la,t0);pzqT=n;(typeof tickT==="function"?tickT:tick)();save()}
  const inCh=()=>typeof CHL!=="undefined"&&!!CHL&&CHL.on,touch=e=>{if(e.type==="pointermove"){const k=e.clientX+","+e.clientY;if(k===mx)return;mx=k}idle();la=Date.now()};
  for(const k of["pointerdown","pointermove","pointerup","touchmove","keydown","wheel"])addEventListener(k,touch,{capture:true,passive:true});
  addEventListener("visibilitychange",idle,true);addEventListener("pageshow",idle,true);setInterval(idle,1000);
  new MutationObserver(()=>{if($("pz").hidden)own=false}).observe($("pz"),{attributes:true,attributeFilter:["hidden"]});
  const btn=(k,p,t,s)=>'<button data-dl="'+k+'"><i>'+PIC[p]+"</i><span><b>"+t+"</b><small>"+s+"</small></span></button>";
  // The high scores: airy rows with hair lines below the heading, the bar at the right shows that there is more (Jo, 2026-12-30)
  function list(m,z,r){const a=HL.list(m,z);return'<div class="dlb"><h4>'+$t("Deine Bestenliste")+'</h4><div class="dls"'+(HL.mid?' style="--wl:'+(m==="zeit"?"8;--wn:11":z)+'"':"")+'>'
      +(a.length?a.map((e,i)=>{const go=HL.tap&&HL.tap(e,m),c=HL.mid?HL.mid(e,m):"",s=c||((CUR==="wordle"||CUR==="shiki"?HL.pod:HL.sub)(e,m)||"").replace(/<svg.*?<\/svg>/g,"");return"<"+(go?'button data-bi="'+i+'" data-m="'+m+'" data-z="'+z+'"':"div")+' class="dlr'+(c?/[^\d/]/.test(c)?" w3 tx":" w3":"")+(i===r-1?" hl":"")+'"><i>'+(i<3?cup(i+1):i+1)+"</i><b>"+HL.main(e,m)+"</b><u>"+s+"</u><em>"+(c&&HL.end(e,m)?"<b>"+HL.end(e,m)+"</b>":"")+(i===r-1?$t("Neu##Eintrag"):fd(e.d))+"</em></"+(go?"button":"div")+">"}).join(""):'<div class="dl0">'+$t("Noch keine Einträge")+"</div>")+"</div></div>"}
  // The same head in every result window, also in the Challenge: game and variant, below them size and level with their small pictures
  function kopf(o){const h=head(),t=h.split(" · "),x=[o.k?$n(o.k,"{n} Tipp","{n} Tipps"):"",o.s].filter(Boolean).join(" · ").replace(/<[^>]*>/g,"");
    return CHL.on?CHL.ttl(null,x):CHL.ttl({game:CUR,mode:o.m,size:CUR==="schiffe"||typeof gSz==="undefined"?String(o.z):gSz,level:typeof gLv==="string"?gLv:CUR==="schiffe"&&!DU?gameDiff.toLowerCase():"",zt:t.length>1?t.slice(1).join(" · "):""},x)}
  function end(o){const w=o.w&&o.w.replace(/<[^>]*>/g,"\n").split(/\n/).reduce((a,x)=>Math.max(a,[...x].reduce((q,c)=>q+(c>"\u2e80"?1.7:1),0)),1),fs=w?Math.min(/<br>/.test(o.w)?/(<br>.*){2}/.test(o.w)?24:28:38,Math.max(17,310/(w*.72))):0;
    return'<div class="dlh'+(o.pic?" pic":"")+'">'+cheerPic(o)+(o.pic||"")+'</div><button class="dlx" data-dl="x" aria-label="'+$t("Schließen")+'">'+X+'</button><h3 id="dlgt">'+(o.h||$t("Rätsel gelöst!"))+"</h3>"+(o.a?"<p>"+o.a+"</p>":"")+(o.w?'<div class="dlt w" style="font-size:min('+fs.toFixed(1)+'px,'+(100/w).toFixed(2)+'vw)">'+o.w+"</div>":o.t?'<div class="dlt">'+o.t+"</div>":"")+kopf(o)+(o.n||[]).filter(Boolean).map(x=>"<p>"+x+"</p>").join("")
      +list(o.m,o.z,o.r)+'<div class="dll">'+(o.share?btn("share","share",$t("Ergebnis teilen"),$t("Ohne die Lösung zu verraten")):o.nw===false?"":btn("nw","new",o.nw||$t("Neues Rätsel"),$t("Wieder {was}",{was:head()})))+btn("home","home",$t("Zur Startseite"),$t("Anderes Spiel wählen"))+"</div>"}
  function open(){const b=$("card")||$("mb");b.classList.add("dlg","res");b.setAttribute("role","dialog");b.setAttribute("aria-labelledby","dlgt");const l=b.querySelector(".dls"),h=l.querySelector(".hl");
    CHL.scr(l);l.scrollTop=h?Math.max(0,h.offsetTop-(l.clientHeight-h.offsetHeight)/2):0;
    hush()}
  document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-dl]");if(!b)return;const k=b.dataset.dl,W=$("card");
    if(k==="x")W?closeSheet():closeM();else if(k==="nw")again();else if(k==="home")W?goHome():showStart();else if(DLG.share)DLG.share()});
  return{end,open,again,cheer:cheerPic}})();
// ---- End of the dialogs ----
