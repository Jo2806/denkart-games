// ---- Help (Jo, 2026-12-26): from gemeinsam/hilfe/, put in by einbauen.py. Do not change it here ----
// HELP.open(d) shows the help. What belongs to the game is in d (helpData() of the game):
// v: boxes on top [[small line, name, rule, picture]], goal: text, ex: solved example, how: the controls in one sentence,
// ops: controls [{ic, n: name, s: one sentence, film}], signs and keys: [[icon, text]], lv: levels [[icon, text]], lvx: more on the levels, end: last lines
// film: {keys: [html of the keys below the board], st: steps}; step: {b: board (kept from the step before if missing), t: text,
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
    el.innerHTML='<div class="hf-st"><div class="hf-vp"><div class="hf-b"></div>'+(f.keys?'<div class="hf-ks">'+f.keys.map(k=>"<span>"+k+"</span>").join("")+"</div>":"")+'<i class="hf-fg"></i><i class="hf-fg"></i></div><p class="hf-cp" aria-live="polite"></p><div class="hf-nv"><button data-hf="-1" aria-label="Schritt zurück">'+arr(-1)+'</button><div class="hf-dt">'+S.map(()=>"<i></i>").join("")+'</div><button data-hf="1" aria-label="Nächster Schritt">'+arr(1)+"</button></div></div>";
    const q=s=>el.querySelector(s),bd=q(".hf-b"),vp=q(".hf-vp"),cp=q(".hf-cp"),F=el.querySelectorAll(".hf-fg"),K=[...el.querySelectorAll(".hf-ks span")],T=new Set();let i=-1,auto=!still();
    if(!S.some(s=>s.z))vp.classList.add("open");
    // The text keeps the height of the longest step, so nothing below it moves
    let h=0;for(const s of S){cp.innerHTML=s.t;h=Math.max(h,cp.offsetHeight)}cp.style.minHeight=h+"px";
    const at=(ms,fn)=>{const t=setTimeout(()=>{T.delete(t);fn()},ms);T.add(t)};
    const draw=s=>{if(bd.dataset.n!==s.b){bd.innerHTML=s.b;bd.dataset.n=s.b}bd.style.transform=s.z?"scale("+s.z+")":"";K.forEach((k,j)=>k.classList.toggle("on",!!s.on&&s.on.includes(j)))};
    const move=(e,x,y)=>{e.style.transform="translate("+x+"px,"+y+"px)"};
    function go(n){T.forEach(clearTimeout);T.clear();i=(n+S.length)%S.length;const s=S[i],a=S[i-1];cp.innerHTML=s.t;el.querySelectorAll(".hf-dt i").forEach((d,j)=>d.classList.toggle("on",j===i));
      const P=s.k!=null?[K[s.k].offsetLeft+K[s.k].offsetWidth/2,K[s.k].offsetTop+K[s.k].offsetHeight/2]:s.p?s.p.map((v,j)=>v*(j%2?bd.offsetHeight:bd.offsetWidth)):[],drag=s.m==="drag";
      if(a)draw(a);
      F.forEach((e,j)=>{const on=P.length>j*2,was=e.classList.contains("vis");if(!was&&on){e.style.transition="none";const w=vp.offsetWidth;move(e,drag||j||s.z?P[j*2]:w*.86,drag||j||s.z?P[j*2+1]:vp.offsetHeight*.96);e.offsetWidth;e.style.transition=""}
        e.classList.toggle("vis",on);e.classList.toggle("dn",on&&drag);e.classList.remove("hold");if(on)move(e,P[j*2],P[j*2+1])});
      at(P.length&&!still()?drag?380:650:0,()=>{draw(s);F.forEach((e,j)=>{if(P.length<=j*2)return;e.classList.add("dn");if(s.m==="hold")e.classList.add("hold")});if(P.length&&(!s.m||s.m==="tap"))at(420,()=>F.forEach(e=>e.classList.remove("dn")))});
      if(auto)at(Math.max(2300,1300+42*cp.textContent.length)+(i===S.length-1?1400:0),()=>go(i+1))}
    q(".hf-nv").onclick=e=>{const b=e.target.closest("button");if(!b)return;auto=false;go(i+ +b.dataset.hf)};
    run={off(){T.forEach(clearTimeout);T.clear()}};draw(S[0]);go(0)}
  // Films every game needs in the same way
  const zoom=b=>({st:[{b,t:"Setze zwei Finger auf das Spielfeld."},{b,p:[.4,.5,.6,.5],m:"down",t:"Lege sie nebeneinander."},{b,p:[.14,.5,.86,.5],m:"drag",z:1.9,t:"Ziehe sie auseinander. Das Spielfeld wird größer."},{b,p:[.4,.5,.6,.5],m:"drag",t:"Ziehe sie zusammen. Du siehst wieder alles."}]});
  const zic='<svg viewBox="0 0 34 34" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14L29 5M22 5h7v7M14 20L5 29M12 29H5v-7"/></svg>';
  function open(d,L){L=L||"1";const m=$("mb");stop();$("mo").hidden=false;m.className="hbox hf hf-c"+L;m.scrollTop=0;
    const V=d.v.map(([s,n,r,p])=>'<div class="hf-v"><div class="mi">'+p+"</div><div><small>"+s+"</small><b>"+n+"</b><p>"+r+"</p></div></div>").join(""),
      G="<h3>Ziel</h3><p>"+d.goal+'</p><div class="hf-ex">'+d.ex+"</div>",SG="<h3>Auf dem Spielfeld</h3>"+d.signs.map(row()).join(""),KY="<h3>Tasten</h3>"+d.keys.map(row(1)).join(""),
      LV="<h3>Schwierigkeit</h3>"+d.lv.map(row()).join("")+(d.lvx?"<p>"+d.lvx+"</p>":""),EN='<p class="hf-q">'+d.end+"</p>",ok='<button class="main" id="hpok">Los geht’s</button>',hd='<div class="hh"><h2>Anleitung</h2><button class="hx" aria-label="Schließen">✕</button></div>';
    if(L==="1"){m.innerHTML=hd+'<div class="hf-sc">'+V+G+"<h3>Bedienung</h3><p>"+d.how+'</p><p class="hf-q">Tippe auf eine Zeile, dann siehst du, wie es geht.</p><div class="hf-ls">'+d.ops.map((o,i)=>'<div class="hf-it"><button class="hf-hd" aria-expanded="false" data-hf="'+i+'"><div class="ic">'+o.ic+"</div><span><b>"+o.n+"</b>"+o.s+"</span>"+chev+'</button><div class="hf-bd" hidden></div></div>').join("")+"</div>"+SG+KY+LV+EN+"</div>"+'<div class="hf-ft">'+ok+"</div>";
      m.querySelector(".hf-ls").onclick=e=>{const b=e.target.closest(".hf-hd");if(!b)return;const was=b.getAttribute("aria-expanded")==="true",sc=m.querySelector(".hf-sc"),y=b.getBoundingClientRect().top;
        stop();m.querySelectorAll(".hf-hd").forEach(x=>{x.setAttribute("aria-expanded","false");x.nextSibling.hidden=true;x.nextSibling.innerHTML=""});
        if(!was){b.setAttribute("aria-expanded","true");const c=b.nextSibling;c.hidden=false;film(c,d.ops[b.dataset.hf].film);
          // The tapped line stays under the finger; the picture comes into view as a whole
          const z=sc.getBoundingClientRect().height/sc.offsetHeight||1;sc.scrollTop+=(b.getBoundingClientRect().top-y)/z;const o=(c.getBoundingClientRect().bottom-sc.getBoundingClientRect().bottom)/z+10;if(o>0)sc.scrollBy({top:o,behavior:still()?"auto":"smooth"})}}}
    else if(L==="2"){m.innerHTML=hd+'<div class="hf-tb" role="tablist">'+["Regeln","Bedienung","Symbole","Stufen"].map((t,i)=>'<button role="tab" data-hf="'+i+'">'+t+"</button>").join("")+'</div><div class="hf-sc"></div><div class="hf-ft">'+ok+"</div>";
      const sc=m.querySelector(".hf-sc"),op=i=>{m.querySelectorAll(".hf-ch button").forEach((b,j)=>b.classList.toggle("on",i===j));film(m.querySelector(".hf-fl"),d.ops[i].film)},
        tab=i=>{stop();m.querySelectorAll(".hf-tb button").forEach((b,j)=>b.setAttribute("aria-selected",i===j));sc.scrollTop=0;sc.innerHTML=[V+G+EN,"<p>"+d.how+'</p><div class="hf-ch">'+d.ops.map((o,j)=>'<button data-hf="'+j+'">'+o.ic+"<span>"+o.n+"</span></button>").join("")+'</div><div class="hf-fl"></div>',SG+KY,LV][i];if(i===1)op(0)};
      m.querySelector(".hf-tb").onclick=e=>{const b=e.target.closest("button");if(b)tab(+b.dataset.hf)};sc.onclick=e=>{const b=e.target.closest(".hf-ch button");if(b)op(+b.dataset.hf)};tab(0)}
    else{const C=[V+G,...d.ops.map(o=>"<h3>"+o.n+"</h3><p>"+o.s+'</p><div class="hf-fl"></div>'),SG,KY,LV+EN];
      m.innerHTML=hd+'<div class="hf-pg">'+C.map(c=>'<div class="hf-sc">'+c+"</div>").join("")+'</div><div class="hf-ft"><div class="hf-dt">'+C.map(()=>"<i></i>").join("")+'</div><button class="main" id="hfn">Weiter</button></div>';
      const pg=m.querySelector(".hf-pg"),nx=$("hfn");let at=-1;const see=()=>{const i=Math.round(pg.scrollLeft/pg.clientWidth);if(i===at)return;at=i;stop();m.querySelectorAll(".hf-ft .hf-dt i").forEach((x,j)=>x.classList.toggle("on",i===j));nx.textContent=i===C.length-1?"Los geht’s":"Weiter";const o=d.ops[i-1];if(o)film(pg.children[i].querySelector(".hf-fl"),o.film)};
      pg.onscroll=see;nx.onclick=e=>{e.stopPropagation();if(at===C.length-1)closeM();else pg.scrollTo({left:(at+1)*pg.clientWidth,behavior:still()?"auto":"smooth"})};see()}}
  return{open,stop,zoom,zic}})();
// ---- End of the help ----
