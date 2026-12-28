// Full screen view of the pages: swipe to turn, a string of pearls below to jump, two fingers or a double tap to zoom.
// Opened with gross(page) from the preview, the storyboard, the page editor and the cover.
const NAME_SEITE={cover:$t("Titelseite"),inhalt:$t("Inhalt"),regeln:$t("So geht’s"),loesung:$t("Lösungen"),notiz:$t("Notizen"),rueck:$t("Rückseite")};
const seitenName=p=>p.t==="raetsel"?SPIELE[p.s.g].n+(p.s.v==="classic"?"":", "+VARI[p.s.g].v[p.s.v].n):NAME_SEITE[p.t];

// Which pearls get a number: the first, the last and round steps between them, "platz" pixels apart
function perlenZahlen(n,breite,platz=32){
  const gap=breite/Math.max(1,n-1),step=[1,2,5,10,20,50].find(s=>s*gap>=platz)||100,L=[1];
  for(let k=step===1?2:step;k<n;k+=step)if((k-1)*gap>=22&&(n-k)*gap>=22)L.push(k);
  if(n>1)L.push(n);
  return L}

function gross(start){
  const n=P.length,F=format(B),GAP=16,ruhig=matchMedia("(prefers-reduced-motion:reduce)").matches,app=$("#app"),vorher=document.activeElement;
  const g=el(`<div class="gross" role="dialog" aria-modal="true" aria-label="${$t("Seiten groß ansehen")}">
    <div class="spur"></div><button class="gz" aria-label="${$t("Schließen")}">${I.x}</button>
    <button class="gp" data-d="-1" aria-label="${$t("Vorherige Seite")}">${I.li}</button><button class="gp" data-d="1" aria-label="${$t("Nächste Seite")}">${I.re}</button>
    <div class="gu"><div class="gt"><span></span><b role="status"></b></div>
      <div class="kette" role="slider" tabindex="0" aria-label="${$t("Seite")}" aria-valuemin="1" aria-valuemax="${n}"><div class="kl"><u></u><s></s></div></div></div></div>`);
  const T=$(".spur",g),K=$(".kette",g),L=$(".kl",K),knopf=$("s",L),name=$(".gt span",g),zahl=$(".gt b",g);
  let W,H,per,w,h,oben,S=[],cur=start,s=0,z=1,ziehen=false,ziel=null,pumpe=0,ruhe=0;
  // slide <-> pages. Two pages side by side (as in the open booklet) when the screen is wide
  const slideVon=i=>per===2?Math.ceil(i/2):i,seitenVon=k=>(per===2?[2*k-1,2*k]:[k]).filter(i=>i>=0&&i<n);
  const schritt1=()=>W+GAP;

  // ---- pages: only those near the visible one are drawn, the nearest first, one per frame
  function malen1(k,zoom){for(const c of S[k].c){const q=Math.min(DPR0,Math.sqrt(12e6/(w*h*zoom*zoom)))/DPR0;c._w=w*zoom*q;c._neu()}S[k].z=zoom}
  function fuellen(k){const o=S[k];if(o.c.length)return;for(const i of seitenVon(k)){const c=document.createElement("canvas");c._i=i;c._da=true;c._neu=()=>{if(P[i]){maleSeite(c,i,c._w);c._alt=false}};offen.add(c);o.b.append(c);o.c.push(c)}malen1(k,1)}
  function leeren(k){const o=S[k];for(const c of o.c){offen.delete(c);c.remove();c.width=c.height=0}o.c=[]}
  function pumpen(){if(pumpe||!g.isConnected)return;pumpe=requestAnimationFrame(()=>{pumpe=0;for(const d of[0,1,-1,2,-2]){const o=S[s+d];if(o&&!o.c.length){fuellen(s+d);return pumpen()}}S.forEach((o,k)=>{if(Math.abs(k-s)>3&&o.c.length)leeren(k)})})}

  // ---- layout, again after the screen was turned
  function bauen(){
    T.style.bottom=$(".gu",g).offsetHeight+"px";W=T.clientWidth;H=T.clientHeight;per=B.art!=="blatt"&&W>H*1.1?2:1;
    // the X never covers a page: the page stays below it or leaves room beside it, whatever is larger
    const x0=$(".gz",g),r=F.w/F.h,unter=x0.offsetTop+x0.offsetHeight+8,a=Math.min(W/per,(H-unter)*r),b=Math.min((W-2*(W-x0.offsetLeft+8))/per,H*r);w=Math.max(a,b);h=w/r;oben=a>=b?unter:0;
    z=1;S.forEach((_,k)=>leeren(k));T.innerHTML="";S=[];
    const m=slideVon(n-1)+1;
    for(let k=0;k<m;k++){const e=el('<div class="gs"><div class="gb"></div></div>'),b=$(".gb",e);for(const i of seitenVon(k)){b.style.setProperty("--n",seitenVon(k).length)}S.push({e,b,c:[],z:1});T.append(e);legen(k,1)}
    const bw=L.clientWidth,x=i=>n>1?100*i/(n-1):50,zahlen=perlenZahlen(n,bw),alle=bw/Math.max(1,n-1)>=9;
    $$("i,em",L).forEach(e=>e.remove());
    for(let i=0;i<n;i++){const t=zahlen.includes(i+1);if(alle||t)L.append(el(`<i class="${t?"":"kln"}" data-p="${i}" style="left:${x(i)}%"></i>`));if(t)L.append(el(`<em data-p="${i}" style="left:${x(i)}%">${i+1}</em>`))}
    s=slideVon(cur);T.scrollLeft=s*schritt1();zeigen();pumpen()}
  // size and place of the pages of one slide
  function legen(k,zoom){const o=S[k],m=seitenVon(k).length,bw=w*m*zoom,bh=h*zoom;
    o.b.style.width=bw+"px";o.b.style.height=bh+"px";o.b.style.marginLeft=Math.max(0,(W-bw)/2)+"px";o.b.style.marginTop=Math.max(zoom>1?$(".gz",g).offsetTop+54:oben,(H-bh)/2)+"px";o.e.classList.toggle("zoom",zoom>1)}
  function zeigen(pos){
    const V=seitenVon(s),p=P[cur]||P[V[0]];if(!p)return;
    knopf.style.left=(n>1?100*Math.max(0,Math.min(n-1,pos??cur))/(n-1):50)+"%";
    const zwei=V.length>1&&V.every(i=>P[i].t==="raetsel")&&V.map(i=>P[i].s.g);
    name.textContent=!zwei||seitenName(P[V[0]])===seitenName(P[V[1]])?seitenName(p):zwei[0]===zwei[1]?SPIELE[zwei[0]].n:$t("{a} und {b}",{a:SPIELE[zwei[0]].n,b:SPIELE[zwei[1]].n});
    zahl.textContent=V.length>1&&!ziehen?$t("{a} und {b} von {c}",{a:V[0]+1,b:V[1]+1,c:n}):$t("{a} von {b}",{a:cur+1,b:n});
    K.setAttribute("aria-valuenow",cur+1);K.setAttribute("aria-valuetext",$t("Seite {a} von {b}",{a:cur+1,b:n})+", "+seitenName(p));
    knopf.dataset.n=cur+1;
    $$("[data-p]",L).forEach(e=>{e.classList.toggle("y",+e.dataset.p===cur);if(e.tagName==="I")e.classList.toggle("f",+e.dataset.p<cur)});
    $("[data-d='-1']",g).disabled=s<=0;$("[data-d='1']",g).disabled=s>=S.length-1}

  // ---- turning
  function springen(i){cur=Math.max(0,Math.min(n-1,i));const k=slideVon(cur);if(k!==s){entzoomen();s=k;T.scrollLeft=s*schritt1();pumpen()}zeigen()}
  function weiterBlaettern(d){const k=Math.max(0,Math.min(S.length-1,(ziel??s)+d));ziel=k;entzoomen();T.scrollTo({left:k*schritt1(),behavior:ruhig?"auto":"smooth"})}
  T.addEventListener("scroll",()=>{if(ziehen)return;const x=T.scrollLeft/schritt1(),k=Math.max(0,Math.min(S.length-1,Math.round(x)));
    if(k!==s){const alt=s;if(z>1){z=1;legen(alt,1);S[alt].e.scrollTo(0,0);if(S[alt].c.length)malen1(alt,1)}s=k;cur=seitenVon(k)[0];pumpen()}
    zeigen(per===1?x:undefined);clearTimeout(ruhe);ruhe=setTimeout(()=>{ziel=null;zeigen();pumpen()},130)},{passive:true});

  // ---- string of pearls: slide or tap, the page follows at once
  const beiX=x=>{const r=L.getBoundingClientRect();return Math.round((x-r.left)/r.width*(n-1))};
  K.onpointerdown=e=>{if(e.button)return;e.preventDefault();K.focus({preventScroll:true});K.setPointerCapture(e.pointerId);ziehen=true;ziel=null;g.classList.add("zieht");springen(beiX(e.clientX))};
  K.onpointermove=e=>{if(ziehen)springen(beiX(e.clientX))};
  K.onpointerup=K.onpointercancel=()=>{if(!ziehen)return;ziehen=false;g.classList.remove("zieht");T.scrollLeft=s*schritt1();zeigen();pumpen()};

  // ---- zoom: the point under the fingers stays where it is
  function zoomen(neu,x,y,fertig){const o=S[s];neu=Math.max(1,Math.min(4,neu));const r=o.b.getBoundingClientRect(),fx=(x-r.left)/r.width,fy=(y-r.top)/r.height;z=neu;legen(s,z);
    const e=o.e,q=o.b.getBoundingClientRect();e.scrollLeft+=q.left+fx*q.width-x;e.scrollTop+=q.top+fy*q.height-y;if(fertig)fertigZoom()}
  function fertigZoom(){if(z<1.08){z=1;legen(s,1);S[s].e.scrollTo(0,0)}if(S[s].c.length&&S[s].z!==z)malen1(s,z)}
  function entzoomen(){if(z>1){z=1;fertigZoom()}}
  let kneif=null;const mitte=t=>[(t[0].clientX+t[1].clientX)/2,(t[0].clientY+t[1].clientY)/2],abstand=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
  T.addEventListener("touchstart",e=>{if(e.touches.length===2){e.preventDefault();kneif={d:abstand(e.touches),z,m:mitte(e.touches)};T.classList.add("fest")}},{passive:false});
  T.addEventListener("touchmove",e=>{if(!kneif||e.touches.length<2)return;e.preventDefault();const m=mitte(e.touches);zoomen(kneif.z*abstand(e.touches)/kneif.d,...m);S[s].e.scrollLeft-=m[0]-kneif.m[0];S[s].e.scrollTop-=m[1]-kneif.m[1];kneif.m=m},{passive:false});
  const los=e=>{if(kneif&&e.touches.length<2){kneif=null;T.classList.remove("fest");fertigZoom()}};T.addEventListener("touchend",los);T.addEventListener("touchcancel",los);
  T.addEventListener("wheel",e=>{if(e.ctrlKey){e.preventDefault();zoomen(z*Math.exp(-e.deltaY/120),e.clientX,e.clientY);clearTimeout(T._w);T._w=setTimeout(fertigZoom,160)}},{passive:false});
  // two taps zoom
  let tipp=null;T.onclick=e=>{if(tipp&&e.timeStamp-tipp.t<320&&Math.hypot(e.clientX-tipp.x,e.clientY-tipp.y)<40){tipp=null;zoomen(z>1?1:2.4,e.clientX,e.clientY,true)}else tipp={t:e.timeStamp,x:e.clientX,y:e.clientY}};

  // ---- open and close
  function zu(){removeEventListener("keydown",taste,true);removeEventListener("resize",dreh);cancelAnimationFrame(pumpe);clearTimeout(ruhe);S.forEach((_,k)=>leeren(k));g.remove();app.inert=false;if(buehne.zu&&$(".buehne"))buehne.zu(cur);vorher&&vorher.isConnected&&vorher.focus({preventScroll:true})}
  function taste(e){const k=e.key,d={ArrowRight:1,ArrowLeft:-1,PageDown:1,PageUp:-1}[k];
    if(k==="Escape"){e.stopPropagation();e.preventDefault();zu()}
    else if(d){e.stopPropagation();e.preventDefault();weiterBlaettern(d)}
    else if(k==="Home"||k==="End"){e.stopPropagation();e.preventDefault();springen(k==="Home"?0:n-1)}
    else if(k==="Tab"){e.stopPropagation();e.preventDefault();const Q=$$("button:not(:disabled),[tabindex]",g).filter(b=>b.offsetWidth),i=Q.indexOf(document.activeElement);Q[(i+(e.shiftKey?-1:1)+Q.length)%Q.length].focus()}}
  const dreh=()=>{clearTimeout(dreh.t);dreh.t=setTimeout(()=>{if(g.isConnected&&(T.clientWidth!==W||g.clientHeight-$(".gu",g).offsetHeight!==H))bauen()},120)};
  g.addEventListener("click",e=>{const b=e.target.closest(".gp");if(b)weiterBlaettern(+b.dataset.d);else if(e.target.closest(".gz"))zu()});
  addEventListener("keydown",taste,true);addEventListener("resize",dreh);document.body.append(g);app.inert=true;bauen();$(".gz",g).focus({preventScroll:true})}

// Cover and back page side by side, both the same size. A tap on one of them opens it alone, there it can be zoomed
function paar(...L){
  const app=$("#app"),vorher=document.activeElement,F=format(B);
  const g=el(`<div class="gross paar" role="dialog" aria-modal="true" aria-label="${$t("Titelseite und Rückseite")}"><button class="gz" aria-label="${$t("Schließen")}">${I.x}</button><div class="pa">${L.map(i=>`<button data-p="${i}" aria-label="${$t("{t} groß ansehen",{t:NAME_SEITE[P[i].t]})}"><canvas></canvas><b>${NAME_SEITE[P[i].t]}</b></button>`).join("")}</div><p>${$t("Antippen zum Vergrößern")}</p></div>`);
  const malen2=()=>{const w=Math.min((g.clientWidth-40-16)/2,(g.clientHeight-230)*F.w/F.h);$$("[data-p]",g).forEach(b=>{const c=$("canvas",b);maleSeite(c,+b.dataset.p,w,0,true);c.style.width=w+"px"})};
  const oben=()=>$$(".gross").pop()===g;
  function zu(){removeEventListener("keydown",taste,true);removeEventListener("resize",malen2);g.remove();app.inert=false;vorher&&vorher.isConnected&&vorher.focus({preventScroll:true})}
  function taste(e){if(!oben())return;if(e.key==="Escape"){e.stopPropagation();e.preventDefault();zu()}else if(e.key==="Tab"){e.preventDefault();const Q=$$("button",g),i=Q.indexOf(document.activeElement);Q[(i+(e.shiftKey?-1:1)+Q.length)%Q.length].focus()}}
  g.onclick=e=>{const b=e.target.closest("[data-p]");if(b)gross(+b.dataset.p);else zu()};
  addEventListener("keydown",taste,true);addEventListener("resize",malen2);document.body.append(g);app.inert=true;malen2();$(".gz",g).focus({preventScroll:true})}
