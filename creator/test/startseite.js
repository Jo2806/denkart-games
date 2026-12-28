// Only for the test version: a copy of the app's start page with the choice "Rätsel spielen | Rätselbuch drucken",
// once as full version and once as demo. Run: node test/startseite.js  (writes test/startseite.html, bauen.py --test puts it in).
// The CSS below is the draft for the real start page. Goes away once the choice is part of index.html.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const CSS=`
.hm.nw{--kopf:60px;--kp:0px;height:100vh;height:100svh;min-height:0;padding:0 20px max(20px,env(safe-area-inset-bottom));overflow:hidden}
.dm-on .hm.nw{--kp:var(--kopf)}
.hm.nw::before,.hm.nw .gw::before,.hm.nw .gw::after{display:none!important}
.hm.nw>*{flex-shrink:0}
.hm.nw .logo{margin:calc(env(safe-area-inset-top) + var(--kp) + 31px) auto 0!important;font-size:clamp(38px,12vw,48px)}
.hm.nw .l2{width:auto;margin:.12em -.03em 0 .065em;padding:0}.hm.nw .l2 span{font-size:.33em}
.hm.nw .wa{display:flex;justify-content:center;align-items:center;margin:28px auto 0}.dm-on .hm.nw .wa{margin-top:22px}
.hm.nw .wa button{border:0;background:none;font-size:17px;font-weight:500;color:var(--dim);padding:6px 0 8px;position:relative}
.hm.nw .wa button::before{content:"";position:absolute;inset:-6px -8px}
.hm.nw .wa .a{color:var(--tx);font-weight:700}.wa .a::after{content:"";position:absolute;left:0;right:0;bottom:0;height:3px;border-radius:2px;background:var(--gold)}
.hm.nw .wa s{width:1px;height:17px;background:var(--ln2);margin:0 16px}
.hm.nw .wa span{display:grid}.wa span::after{content:attr(data-t);font-weight:700;height:0;visibility:hidden;overflow:hidden}
.hm.nw.nw .gw{display:block;flex:none!important;margin:28px 0 auto!important;padding:0!important}.dm-on .hm.nw.nw .gw{margin:auto 0!important}
.hm.nw>.ft{margin-top:0!important}
/* The pictures take the height that is left, so the pearls never touch the keys below, whatever the phone keeps free at the top */
.hm.nw{--u:calc(100svh - env(safe-area-inset-top) - env(safe-area-inset-bottom))}.hm.nw .pic svg{max-height:max(64px,calc((var(--u) - 534px - var(--kp))/2))!important}
.hm.nw .kopf{position:absolute;top:0;left:50%;width:100vw;transform:translateX(-50%);padding-top:env(safe-area-inset-top);background:#292a2d;border-bottom:1.5px solid var(--gold)}
.hm.nw .kopf #dmv{position:static;width:100%;max-width:480px;height:var(--kopf);min-height:0;margin:0 auto;padding:0 24px;justify-content:flex-start;gap:14px}
.hm.nw #dmv *{flex-shrink:0;min-width:auto}.hm.nw #dmv .dmk{width:26px;height:36px}.hm.nw #dmv small{display:flex}
.hm.nw #dmv>svg:last-child{margin-left:auto;width:19px;height:19px;color:var(--dmg)}
@media(max-height:700px){.hm.nw{--kopf:50px;padding-bottom:12px}.hm.nw .logo{margin-top:calc(env(safe-area-inset-top) + var(--kp) + 22px)!important;font-size:clamp(34px,6vh,40px)}.hm.nw.nw .wa{margin-top:8px}.hm.nw .pic svg{max-height:calc((var(--u) - 468px - var(--kp))/2)!important}.hm.nw .tile{padding-bottom:11px}.hm.nw .pic{margin-bottom:9px}.hm.nw .grp{margin-top:4px}}
@media(max-height:600px){.hm.nw .logo{margin-top:calc(env(safe-area-inset-top) + var(--kp) + 22px)!important}.hm.nw .pic svg{max-height:calc((var(--u) - 426px - var(--kp))/2)!important}}
@media(max-width:340px){.hm.nw .wa button{font-size:15px}.hm.nw .wa s{margin:0 11px}.hm.nw .kopf #dmv{padding:0 16px;gap:10px}.hm.nw #dmv small{font-size:11px}}
/* Full version (Jo, 15:51): wordmark a little higher than live, tiles and pearls a little lower, the choice between them with air on both sides, a bit nearer to the tiles */
:not(.dm-on)>.hm.nw{--v:calc(100svh - env(safe-area-inset-top));--lo:calc(env(safe-area-inset-top) + clamp(24px,calc(var(--v)*.2 - 98px),80px));padding-bottom:20px}
:not(.dm-on)>.hm.nw.nw .logo{margin-top:var(--lo)!important}
:not(.dm-on)>.hm.nw.nw .wa{margin-top:clamp(16px,calc(var(--v)*.09 - 40px),40px)}
:not(.dm-on)>.hm.nw.nw .gw{margin-top:clamp(12px,calc(var(--v)*.07 - 33px),30px)!important}
@media(max-height:700px){:not(.dm-on)>.hm.nw{padding-bottom:12px}}
/* Demo (Jo, 15:55): the free room between the head and the keys is shared evenly around wordmark, choice, tiles and pearls; the pictures only shrink when the gaps would get narrow */
.dm-on>.hm.nw.nw{--v:calc(100svh - env(safe-area-inset-top));padding:calc(env(safe-area-inset-top) + var(--kopf) + 8px) 20px 20px}
.dm-on>.hm.nw.nw .logo,.dm-on>.hm.nw.nw .wa{margin-top:auto!important}
.dm-on>.hm.nw.nw .gw{margin:auto 0!important}.dm-on>.hm.nw.nw>.ft{margin-top:8px!important}
@media(min-height:701px){.dm-on>.hm.nw.nw .wa{position:relative;top:3px}}
.dm-on>.hm.nw.nw .pic svg{max-height:calc((var(--v) - 608px)/2)!important}
@media(max-height:700px){.dm-on>.hm.nw.nw{padding-top:calc(env(safe-area-inset-top) + var(--kopf) + 4px);padding-bottom:12px}.dm-on>.hm.nw.nw>.ft{margin-top:4px!important}.dm-on>.hm.nw.nw .pic svg{max-height:calc((var(--v) - 510px)/2)!important}}
@media(max-height:600px){.dm-on>.hm.nw.nw .pic svg{max-height:calc((var(--v) - 470px)/2)!important}}`;
// ---- Printing: the same page, only the pictures, the stars and the two keys change
const DRUCK=`
.hm.nw{--lt:calc(env(safe-area-inset-top) + var(--kp) + 31px)}
.hm.nw .pic{transition:filter .3s,opacity .3s}.dr .pic{filter:invert(1) grayscale(1) contrast(1.12) brightness(1.04)}
.hm.nw .tile{transition:transform .12s ease-out,opacity .3s,border-color .3s}.dr .tile.day{background:var(--tile)!important;border-color:var(--ln)}.dr .tile.ja{border-color:var(--gold)!important}.dr .tile.nu{opacity:.38}
.hm.nw .fv,.hm.nw .rib,.hm.nw .hk,.hm.nw .gear,.hm.nw .lb,.hm.nw .alw,.hm.nw .dz{transition:opacity .3s,visibility .3s}
.dr .fv,.dr .rib,.dr .gear,.hm.nw:not(.dr) :is(.hk,.lb,.alw,.dz),.dr .nu .hk{opacity:0;visibility:hidden}
.hm.nw .hk{position:absolute;z-index:1;right:7px;bottom:12px;width:23px;height:23px;border-radius:7px;border:1.8px solid var(--ln2);display:grid;place-items:center;pointer-events:none}.hk svg{width:15px;height:15px;stroke-width:2.6;opacity:0}.ja .hk{background:var(--gold);border-color:var(--gold);color:#1b1c1e}.ja .hk svg{opacity:1}
.hm.nw svg.i,.hm.nw .hk svg,.hm.nw .lb svg,.hm.nw .dz svg{fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round}
.hm.nw .wf{--hb:#4c4a45;position:absolute;z-index:5;left:50%;margin:0;transform:translate(-50%,-6px) scale(.96);transform-origin:70% 0;padding:12px 20px 13px;border-radius:22px;background:var(--hb);color:var(--tx);font-size:16px;font-weight:600;line-height:1.35;text-align:center;white-space:nowrap;box-shadow:0 8px 24px rgba(0,0,0,.4);pointer-events:none;opacity:0;visibility:hidden;transition:opacity .25s,transform .25s,visibility .25s}.hm.nw .wf.auf{opacity:1;visibility:visible;transform:translateX(-50%)}
.hm.nw .wf::before{content:"";position:absolute;left:70%;top:-13px;width:26px;height:14px;margin-left:-13px;background:var(--hb);clip-path:path("M0 14C7 14 10 8 13 0C16 8 19 14 26 14Z")}
.hm.nw .ft{position:relative}.hm.nw .lb{position:absolute;inset:0;display:flex;align-items:center}
.hm.nw .alw{position:absolute;left:50%;bottom:calc(100% + 1px);transform:translateX(-50%);height:30px;padding:0 16px;border:0;background:none;color:var(--gold);font-size:15px;font-weight:600;white-space:nowrap}.hm.nw .alw::before{content:"";position:absolute;inset:-4px 0 0}
.lb p{flex:1;display:flex;align-items:center;gap:12px;margin:0;font-weight:700;font-size:min(15.5px,4vw);white-space:nowrap}.lb p::before,.lb p::after{content:"";flex:1;height:2px;background:var(--gold);opacity:.75}
.zk{width:58px;height:58px;padding:0;border-radius:50%;border:2px solid var(--gold);background:none;color:var(--gold);display:grid;place-items:center;flex:none}.zk svg{width:25px;height:25px;stroke-width:2.2}.zk.w{background:var(--gold);color:#1b1c1e}.zk:disabled{border-color:var(--ln);background:none;color:var(--ln2)}
.puls{animation:puls 2.2s ease-in-out infinite}@keyframes puls{0%,100%{transform:none;box-shadow:0 0 0 0 rgba(201,177,122,.45)}45%{transform:scale(1.06)}75%{box-shadow:0 0 0 13px rgba(201,177,122,0)}}
.hm.nw .dz{position:absolute;right:20px;top:calc(var(--lt) + 6px);width:36px;height:36px;padding:0;border-radius:50%;border:1.5px solid var(--ln);background:var(--panel);color:var(--dim);font-weight:700;font-size:16px;display:grid;place-items:center}.hm.nw .dz.li{right:auto;left:20px}.dz svg{width:18px;height:18px;stroke-width:2}.hm.nw .dz::before{content:"";position:absolute;inset:-6px}
@media(max-height:700px){.hm.nw{--lt:calc(env(safe-area-inset-top) + var(--kp) + 20px)}.hm.nw .alw{bottom:100%;height:24px}}
:not(.dm-on)>.hm.nw.nw{--lt:var(--lo)}
@media(prefers-reduced-motion:reduce){.hm.nw *{animation:none!important;transition:none!important}}`;
(async()=>{const b=await chromium.launch(),out={};let css='';
 for(const dm of['0','1']){const c=await b.newContext({viewport:{width:393,height:852},hasTouch:true,isMobile:true,locale:'de-DE'});
  await c.addInitScript(d=>{localStorage.setItem('dk-intro','1');localStorage.setItem('dk-demo',d)},dm);
  const p=await c.newPage();await p.goto('file://'+path.resolve(__dirname,'../../index.html'));await p.waitForSelector('#grp button');await p.waitForTimeout(900);
  out[dm]=await p.evaluate(()=>{const h=document.querySelector('#home'),el=(c,t)=>{const e=document.createElement('div');e.className=c;e.innerHTML=t||'';return e},v=h.querySelector('#dmv');
   h.classList.add('nw');h.querySelectorAll('[hidden]:not(#nofv)').forEach(e=>e.remove());
   h.querySelector('.logo').after(el('wa','<button class="a" data-sp><span data-t="Rätsel spielen">Rätsel spielen</span></button><s></s><button data-buch><span data-t="Rätselbuch drucken">Rätselbuch drucken</span></button>'));
   if(v&&v.isConnected){const n=v.querySelectorAll('small b')[1];if(n)n.textContent='242';const k=el('kopf'),pf=v.querySelector('.dmn svg');h.append(k);k.append(v);if(pf)v.append(pf)}
   return h.outerHTML});
  css=await p.evaluate(()=>[...document.querySelectorAll('style')].map(s=>s.textContent).join('\n'));await c.close()}
 css=css.replace(/html:not\(\.dm-on\)/g,'.r:not(.dm-on)').replace(/:root/g,':host').replace(/@font-face\s*{[^}]*}/g,'');
 fs.writeFileSync(path.join(__dirname,'startseite.html'),`<template id="st-css"><style>${css}${CSS}${DRUCK}</style></template>\n<template id="st-voll">${out[0]}</template>\n<template id="st-demo">${out[1]}</template>\n`);
 await b.close()})()
