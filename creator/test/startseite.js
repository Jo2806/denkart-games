// Only for the test version: a copy of the app's start page once as full version and once as demo. Run: node test/startseite.js  (writes test/startseite.html, bauen.py --test puts it in).
// In the app the two pages are apart; the test version is one file and shows both halves with this copy.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{const b=await chromium.launch(),out={};let css='';
 for(const dm of['0','1']){const c=await b.newContext({viewport:{width:393,height:852},hasTouch:true,isMobile:true,locale:'de-DE'});
  await c.addInitScript(d=>{localStorage.setItem('dk-intro','1');localStorage.setItem('dk-demo',d)},dm);
  const p=await c.newPage();await p.goto('file://'+path.resolve(__dirname,'../../index.html'));await p.waitForSelector('#grp button');await p.waitForTimeout(900);
  // As the page looks before anybody has tapped: the hidden parts and what the Creator adds itself go
  out[dm]=await p.evaluate(()=>{const h=document.querySelector('#home'),k=document.querySelector('#kopf');h.querySelectorAll('[hidden]:not(#nofv),.hk,.alw,.lb,.wf').forEach(e=>e.remove());h.querySelectorAll('.nu').forEach(e=>e.classList.remove('nu'));
   h.querySelector('#was').setAttribute('data-sp','');h.querySelector('#wad').setAttribute('data-buch','');return(k.offsetHeight?k.outerHTML:'')+h.outerHTML});
  css=await p.evaluate(()=>[...document.querySelectorAll('style')].map(s=>s.textContent).join('\n'));await c.close()}
 css=css.replace(/html:not\(\.dm-on\)/g,'.r:not(.dm-on)').replace(/:not\(\.dm-on\)>body /g,'.r:not(.dm-on) ').replace(/:root/g,':host').replace(/@font-face\s*{[^}]*}/g,'');
 fs.writeFileSync(path.join(__dirname,'startseite.html'),`<template id="st-css"><style>${css}</style></template>\n<template id="st-voll">${out[0]}</template>\n<template id="st-demo">${out[1]}</template>\n`);
 await b.close()})()
