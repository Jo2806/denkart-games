// ---- "Meine Statistik" (Jo, 2026-12-30): all games together, opened from "Mein Profil"; leads on to the statistics of a game and of the challenges. From gemeinsam/challenge/gesamt.js ----
  // SXP = letters of every game before its keys, einbauen.py reads them out of SX in the games
  const SXP=/*__SX__*/{};
  // Counts like view() in the games (STAT): records in <letters>stat (o = older, a = since then), and the counters <letters>n-..., the larger number counts. W = the last eight weeks
  // g, K0: reads other values than those of this device (preview of geraete.js)
  function played(g0,K0){const G=g0||(k=>ls.get(k)),ob=k=>{try{const o=JSON.parse(G(k));return o&&typeof o==="object"?o:{}}catch(e){return{}}},R={n:0,p:0,G:[],W:[]},wk=t=>{const d=new Date(t);return Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5+3)/7)},w0=wk(Date.now()),wks={};let K=K0||[];if(!K0)try{K=Object.keys(localStorage)}catch(e){}
    for(const g in SXP){const P=SXP[g],D=ob(P+"stat"),A={},lv={},c={};let p=0,n=0,du=0;
      for(const M of[D.o,D.a])for(const q in M||{}){A[q]=(A[q]||0)+(M[q].n||0);p+=M[q].p||0}
      for(const k of K)if(k.startsWith(P+"n-")){const v=+G(k)||0,x=k.slice(P.length+2),i=x.lastIndexOf("-"),l=x.slice(i+1),h=x.slice(0,Math.max(0,i)),j=h.lastIndexOf("-");if(i<0)c[l]=v;else{const q=(h==="daily"?"daily|mittel":j<0?"classic|"+h:h.slice(0,j)+"|"+h.slice(j+1))+"|"+l;A[q]=Math.max(A[q]||0,v)}}
      const vs={};if(g==="schiffe")for(const k of K){const m=/^sv-(duel3?)-\w+$/.exec(k);if(m){const o=ob(k);vs[m[1]]=(vs[m[1]]||0)+(+o.w||0)+(+o.l||0)}}
      const ds={};for(const q in A){const[m,,l]=q.split("|");if(g==="schiffe"&&/^duel3?$/.test(m)){ds[m]=(ds[m]||0)+A[q];continue}n+=A[q];lv[l]=(lv[l]||0)+A[q]}
      for(const m of["duel","duel3"])du+=Math.max(ds[m]||0,vs[m]||0);
      if(Object.keys(c).length){let s=0;for(const l of new Set([...Object.keys(lv).filter(Boolean),...Object.keys(c)]))s+=Math.max(lv[l]||0,c[l]||0);n=Math.max(n,s)}
      n+=du;for(const M of[D.w,D.ow])for(const q in M||{})wks[q]=(wks[q]||0)+M[q];if(n)R.G.push({g,n,p});R.n+=n;R.p+=p}
    R.G.sort((a,b)=>b.n-a.n||b.p-a.p);R.W=[7,6,5,4,3,2,1,0].map(i=>wks[w0-i]||0);R.best=Math.max(0,...Object.values(wks));return R}
  // The statistics tab of "Meine Challenges"; re = where the way back leads
  const chst=re=>{cal();const k=$("chk");k.tb="st";k.re=re;draw(k)};
  function gesamt(){const o=$("chk3");if(o)o.remove();const R=played(),k=document.createElement("div"),n=R.G.length,mx=Math.max(1,...R.W),C=sums(),c=C.L.length,fwd=S(I.fwd,16,2.4),leave=()=>k.remove();let al=n<8;
    const body=()=>{if(!R.n&&!c)return'<section class="xc"><h3>'+$t("Noch keine Zahlen")+'</h3><p class="xe">'+$t("Spiele eine Runde, dann erscheinen hier deine Diagramme.")+"</p></section>";
      return(R.n?'<section class="xc"><div class="xt"><b>'+xN(R.n)+"</b><span>"+$t("Rätsel gespielt")+"</span>"+(R.p>=6e4?"<small>"+xL(R.p)+"</small>":"")+'</div><div class="xq">'+xM($t("Diese Woche"),xN(R.W[7]))+xM($t("Beste Woche"),xN(R.best))+xM($t("Spiele##Statistik"),$t("{a} von {b}",{a:n,b:Object.keys(SXP).length}))+"</div></section>"
        +(R.W.some(Boolean)?xC($t("Letzte 8 Wochen"),$t("gespielte Rätsel je Woche"),'<div class="xv">'+R.W.map(v=>"<div><b>"+(v||"")+"</b>"+(v?'<i class="xm" style="height:'+Math.max(4,84*v/mx)+'px"></i>':"")+"</div>").join("")+'</div><div class="xl">'+R.W.map((_,i)=>"<span>"+(i<7?$t("vor {n}",{n:7-i}):$t("jetzt"))+"</span>").join("")+"</div>"):"")
        +xC($t("Nach Spielen"),$t("nach Häufigkeit"),R.G.slice(0,al?99:6).map(g=>'<button class="xg xgb" data-k="game" data-v="'+g.g+'">'+pic({game:g.g,mode:"classic"})+"<div><b>"+gh({game:g.g})+'</b><div class="xa"><i class="xm" style="width:'+84*g.n/R.G[0].n+'%"></i><em>'+xN(g.n)+"</em></div>"+(g.p>=6e4?"<small>"+$t("{t} Spielzeit",{t:xL(g.p)})+"</small>":"")+"</div>"+fwd+"</button>").join("")+(al?"":'<button class="xx" data-k="all">'+$t("Alle {n} Spiele zeigen",{n})+"</button>")):"")
        +(c?xC($t("Challenges"),"",'<button class="xg xgb xgc" data-k="ch"><div><b>'+$t("{a} von {b} gewonnen",{a:xN(C.pl[1]||0),b:xN(c)})+"</b><small>"+$t("Plätze, Mitspieler und Einladungen")+"</small></div>"+fwd+"</button>"):"")},
      paint=()=>{k.innerHTML='<div><div class="top xh1"><button class="rb" data-k="back" aria-label="'+$t("Zurück")+'">'+S(I.back)+"</button><h1>"+$t("Meine Statistik")+"</h1></div>"+body()+'</div><i class="sb"><u></u></i>';xfit(k);bar1(k)};
    k.id="chk3";k.className="chk";k.onscroll=()=>bar1(k);$("r").append(k);paint();
    // A game shows its own statistics (gameOn()) and comes back here when they are closed
    k.onclick=e=>{const b=e.target.closest("[data-k]");if(!b)return;const c=b.dataset.k;if(c==="back"){leave();profil()}else if(c==="all"){al=true;paint()}else if(c==="ch"){leave();chst(gesamt)}else if(c==="game"){ss.set("dk-sx","1");go(b.dataset.v+"/"+b.dataset.v+".html")}};
    k.onkeydown=e=>{if(e.key==="Escape"){leave();profil()}};k.tabIndex=-1;k.focus({preventScroll:true});new ResizeObserver(()=>{xfit(k);bar1(k)}).observe(k)}
