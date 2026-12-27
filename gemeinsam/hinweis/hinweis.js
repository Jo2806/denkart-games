// ---- Pointer to the help (Jo, 2026-12-26): from gemeinsam/hinweis/, put in by einbauen.py. Do not change it here ----
// The "?" lights up on the start screen, with a message, and at the start of every new puzzle, without one.
// It ends in this game once the help was opened here, or after as many games as chosen on the start page.
// dk-hin: number of games, "0" = off, missing = 5. dk-hn-<prefix>: games started so far, "x" = help was opened
// Wordle names the button on the game screen "help"
{const GB=$("hp")||$("help"),key=()=>"dk-hn-"+SX.p,most=()=>{const v=ls.get("dk-hin");return v===null?5:+v||0},done=()=>ls.get(key())==="x",count=()=>+ls.get(key())||0;
const glow=b=>{b.classList.remove("hn-p");void b.offsetWidth;b.classList.add("hn-p");setTimeout(()=>b.classList.remove("hn-p"),3700)};
// Is the button in sight, with no window above it? If not, look again later
const free=b=>{const r=b.getBoundingClientRect();if(!r.width||document.hidden)return false;const e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return!!e&&b.contains(e)};
let tm=0;const when=(b,ok,fn,n=40)=>{clearTimeout(tm);tm=setTimeout(()=>{if(done()||!ok())return;if(free(b))fn();else if(n)when(b,ok,fn,n-1)},900)};
const hush=()=>{const t=$("toast");if(t.classList.contains("hn-t"))t.classList.remove("on")};
// Any other key takes the message and the light away; when they appear stays the same (Jo, 2026-12-27)
document.addEventListener("click",e=>{if($("toast").classList.contains("hn-t")&&e.target.closest&&e.target.closest("button,a,input,select,label,[role=button],[data-i]")){hush();$("hp0").classList.remove("hn-p")}},true);
const op=HELP.open;HELP.open=function(){ls.set(key(),"x");clearTimeout(tm);[GB,$("hp0")].forEach(b=>b.classList.remove("hn-p"));hush();return op.apply(this,arguments)};
const ts=toast;toast=function(){const t=$("toast");t.classList.remove("hn-t");t.style.left="";return ts.apply(this,arguments)};
const hello=()=>{toast($t("Neu hier? Mit dem Fragezeichen erhältst du eine Anleitung und Bedienhilfen"),5500);const t=$("toast");t.classList.add("hn-t");
  t.innerHTML=$t("<b>Neu hier?</b>Mit dem {zeichen} erhältst du eine<br>Anleitung und Bedienhilfen",{zeichen:"<span role='img' aria-label='"+$t("Fragezeichen")+"'>"+IC("help",20)+"</span>"});
  // Narrow, right below the buttons and level with their right edge, so that most of the title stays in sight; the tip points to the "?" (Jo, 2026-12-26)
  const q=$("hp0"),b=q.parentNode,r=b.getBoundingClientRect(),z=r.width/b.offsetWidth||1,h=q.getBoundingClientRect(),l=r.right/z-t.offsetWidth;
  t.style.top=r.bottom/z+15+"px";t.style.left=l+t.offsetWidth/2+"px";t.style.setProperty("--hx",(h.left+h.width/2)/z-l+"px");glow($("hp0"))};
const ng=newGame;newGame=function(){hush();if(!done()&&!(typeof busy!=="undefined"&&busy===true)){const n=count()+1,m=most();ls.set(key(),n);clearTimeout(tm);
    // After "Rätsel bereit"
    if(n<=m)tm=setTimeout(()=>when(GB,()=>true,()=>glow(GB)),1700)}
  return ng.apply(this,arguments)};
if(most())when($("hp0"),()=>!$("start").hidden&&count()<most(),hello)}
// ---- End of the pointer to the help ----
