// Only for the test version: a still copy of the app's start page with the choice "Rätsel spielen | Rätselbuch drucken",
// once as full version and once as demo. Run: node test/startseite.js  (writes test/startseite.html, bauen.py --test puts it in).
// The CSS below is the draft for the real start page. Goes away once the choice is part of index.html.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const CSS=`
.hm.nw{--kopf:60px;height:100vh;height:100svh;min-height:0;padding:0 20px max(20px,env(safe-area-inset-bottom));overflow:hidden}
.hm.nw::before,.hm.nw .gw::before,.hm.nw .gw::after{display:none!important}
.hm.nw>*{flex-shrink:0}
.hm.nw .logo{margin:calc(env(safe-area-inset-top) + var(--kopf) + 30px) auto 0!important;font-size:clamp(38px,12vw,48px)}
.hm.nw .l2{width:3.05em;margin:.12em .04em 0 auto;padding:0}.hm.nw .l2 span{font-size:.33em}
.hm.nw .wa{display:flex;justify-content:center;align-items:center;margin:22px auto 0}
.hm.nw .wa button{border:0;background:none;font-size:17px;font-weight:500;color:var(--dim);padding:6px 0 8px;position:relative}
.hm.nw .wa button::before{content:"";position:absolute;inset:-6px -8px}
.hm.nw .wa .a{color:var(--tx);font-weight:700}.wa .a::after{content:"";position:absolute;left:0;right:0;bottom:0;height:3px;border-radius:2px;background:var(--gold)}
.hm.nw .wa s{width:1px;height:17px;background:var(--ln2);margin:0 16px}
.hm.nw .wa span{display:grid}.wa span::after{content:attr(data-t);font-weight:700;height:0;visibility:hidden;overflow:hidden}
.hm.nw.nw .gw{display:block;flex:none!important;margin:clamp(12px,calc(12.5vh - 80px),28px) 0 auto!important;padding:0!important}.dm-on .hm.nw.nw .gw{margin:auto 0!important}
.hm.nw>.ft{margin-top:0!important}
/* The pictures take the height that is left, so the pearls never touch the keys below, whatever the phone keeps free at the top */
.hm.nw{--u:calc(100svh - env(safe-area-inset-top) - env(safe-area-inset-bottom))}.hm.nw .pic svg{max-height:max(64px,calc((var(--u) - 588px)/2))!important}
.hm.nw .kopf{position:absolute;top:0;left:50%;width:100vw;transform:translateX(-50%);padding-top:env(safe-area-inset-top);background:#292a2d;border-bottom:1.5px solid var(--gold)}
.hm.nw .kopf #dmv{position:static;width:100%;max-width:480px;height:var(--kopf);min-height:0;margin:0 auto;padding:0 24px;justify-content:flex-start;gap:14px}
.hm.nw #dmv *{flex-shrink:0;min-width:auto}.hm.nw #dmv .dmk{width:26px;height:36px}.hm.nw #dmv small{display:flex}
.hm.nw #dmv>svg:last-child{margin-left:auto;width:19px;height:19px;color:var(--dmg)}
@media(max-height:700px){.hm.nw{--kopf:50px;padding-bottom:12px}.hm.nw .logo{margin-top:calc(env(safe-area-inset-top) + var(--kopf) + 26px)!important;font-size:clamp(34px,6vh,40px)}.hm.nw .wa{margin-top:8px}.hm.nw .pic svg{max-height:calc((var(--u) - 494px)/2)!important}.hm.nw .tile{padding-bottom:11px}.hm.nw .pic{margin-bottom:9px}.hm.nw .grp{margin-top:4px}}
@media(max-height:600px){.hm.nw .logo{margin-top:calc(env(safe-area-inset-top) + var(--kopf) + 26px)!important}.hm.nw .pic svg{max-height:calc((var(--u) - 446px)/2)!important}}
@media(max-width:340px){.hm.nw .wa button{font-size:15px}.hm.nw .wa s{margin:0 11px}.hm.nw .kopf #dmv{padding:0 16px;gap:10px}.hm.nw #dmv small{font-size:11px}}`;
(async()=>{const b=await chromium.launch(),out={};let css='';
 for(const dm of['0','1']){const c=await b.newContext({viewport:{width:393,height:852},hasTouch:true,isMobile:true,locale:'de-DE'});
  await c.addInitScript(d=>{localStorage.setItem('dk-intro','1');localStorage.setItem('dk-demo',d)},dm);
  const p=await c.newPage();await p.goto('file://'+path.resolve(__dirname,'../../index.html'));await p.waitForSelector('#grp button');await p.waitForTimeout(900);
  out[dm]=await p.evaluate(()=>{const h=document.querySelector('#home'),el=(c,t)=>{const e=document.createElement('div');e.className=c;e.innerHTML=t||'';return e},v=h.querySelector('#dmv');
   h.classList.add('nw');h.querySelectorAll('[hidden]').forEach(e=>e.remove());
   h.querySelector('.logo').after(el('wa','<button class="a" aria-current="true"><span data-t="Rätsel spielen">Rätsel spielen</span></button><s></s><button data-buch><span data-t="Rätselbuch drucken">Rätselbuch drucken</span></button>'));
   if(v&&v.isConnected){const n=v.querySelectorAll('small b')[1];if(n)n.textContent='242';const k=el('kopf'),pf=v.querySelector('.dmn svg');h.append(k);k.append(v);if(pf)v.append(pf)}
   return h.outerHTML});
  css=await p.evaluate(()=>[...document.querySelectorAll('style')].map(s=>s.textContent).join('\n'));await c.close()}
 css=css.replace(/html:not\(\.dm-on\)/g,'.r:not(.dm-on)').replace(/:root/g,':host').replace(/@font-face\s*{[^}]*}/g,'');
 fs.writeFileSync(path.join(__dirname,'startseite.html'),`<template id="st-css"><style>${css}${CSS}</style></template>\n<template id="st-voll">${out[0]}</template>\n<template id="st-demo">${out[1]}</template>\n`);
 await b.close()})()
