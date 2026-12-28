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
 // "Entdecken" with the card of the puzzle books and the whole intro, pictures put in as data
 const U=path.resolve(__dirname,'../../ueber'),dat=f=>'data:image/webp;base64,'+fs.readFileSync(path.join(U,f),'base64');let ab='',ab2='';
 {const c=await b.newContext({viewport:{width:393,height:852},locale:'de-DE'});await c.addInitScript(()=>{localStorage.setItem('dk-intro','1');localStorage.setItem('dk-demo','0')});const p=await c.newPage();await p.goto('file://'+path.resolve(__dirname,'../../index.html'));await p.waitForTimeout(900);
  ab=await p.evaluate(()=>{about(true);const a=document.querySelector('#ab');return a.outerHTML});ab2=await p.evaluate(()=>{game('buch');return document.querySelector('#ab').outerHTML});await c.close();ab2=ab2.replace(/ueber\/(buecher-de\.webp)\?v=\d+/g,(m,f)=>dat(f));ab=ab.replace(/ueber\/(buecher-de\.webp)\?v=\d+/g,(m,f)=>dat(f))}
 let intro=fs.readFileSync(path.join(U,'intro.html'),'utf8').replace(/\blocalStorage\./g,'LS.').replace(/(arten-\w+\.webp)\?v=\d+/g,(m,f)=>dat(f)).replace(/'buecher-'\+TXT\.lang\+'\.webp\?v=\d+'/,"BUE[TXT.lang]").replace(/<img src="buecher-'\+TXT\.lang\+'\.webp\?v=\d+"/,`<img src="'+BUE[TXT.lang]+'"`);
 if(/arten-\w+\.webp\?|buecher-'/.test(intro))throw Error('picture of the intro not put in');
 const bue=JSON.stringify(Object.fromEntries(['de','en','es','fr','ja','ko'].map(l=>[l,dat('buecher-'+l+'.webp')])));
 const spiel=`<script type="text/plain" id="st-intro">${intro.replace(/<\/script/g,'<%script')}</script>\n<script id="s-testintro">
// Test version only: plays the intro in a frame of its own. The frame has no storage, so it gets the language and the fonts here
const BUEI=${bue};
function testIntro(ende){const L=TXT.lang,f=document.createElement("iframe"),d=document.createElement("div"),F=[["Geist","400","R"],["Geist","600 700","B"],["Outfit","600","S"],["Outfit","700","O"]].map(([n,w,k])=>"@font-face{font-family:"+n+";font-weight:"+w+";src:url(data:font/ttf;base64,"+FONT[k].d+")}").join("");
  d.id="ti";d.style.cssText="position:fixed;inset:0;z-index:99;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom);box-sizing:border-box;background:radial-gradient(160% 100% at 50% 20%,transparent 0,transparent 67.6%,rgb(196,157,112) 68%),radial-gradient(130% 85% at 50% 0,rgb(251,244,230) 0,rgb(236,220,192) 50%,rgb(207,174,132) 100%)";
  f.style.cssText="display:block;width:100%;height:100%;border:0;background:none";f.setAttribute("sandbox","allow-scripts");f.title="Intro";
  f.srcdoc=document.getElementById("st-intro").textContent.split("<%script").join("</"+"script").replace("<head>",()=>"<head><style>"+F+"</style><script>const LS={getItem:k=>k==='dk-lang'?'"+L+"':null,setItem(){}};const BUE="+JSON.stringify(BUEI)+"</"+"script>");
  const weg=k=>{removeEventListener("message",h);const fort=()=>{d.remove();ende(k)},key=document.querySelector("#st").shadowRoot.querySelector("#abi");if(k||!key||matchMedia("(prefers-reduced-motion:reduce)").matches){d.animate([{opacity:1},{opacity:0}],{duration:350,fill:"forwards"}).onfinish=fort;return}
    // Shrinks into "Intro ansehen", as land() of INTRO in index.html does
    const q=d.getBoundingClientRect(),r=key.getBoundingClientRect(),to=[r.top-q.top,q.right-r.right,q.bottom-r.bottom,r.left-q.left].map(v=>Math.max(0,v)+"px").join(" ")+" round "+getComputedStyle(key).borderTopLeftRadius;
    d.animate([{clipPath:"inset(0px 0px 0px 0px round 0px)"},{clipPath:"inset("+to+")"}],{duration:780,easing:"cubic-bezier(.6,0,.2,1)",fill:"forwards"});d.animate([{opacity:1},{opacity:0}],{duration:300,delay:780,easing:"ease-out",fill:"forwards"}).onfinish=fort;
    key.animate([{transform:"none",boxShadow:"0 0 0 0 #c9b17a"},{transform:"scale(1.07)",boxShadow:"0 0 0 3px #c9b17a",offset:.35},{transform:"none",boxShadow:"0 0 0 3px #c9b17a",offset:.6},{transform:"none",boxShadow:"0 0 0 3px transparent"}],{duration:1100,delay:720,easing:"ease-out"})},h=e=>{if(e.source!==f.contentWindow||!e.data)return;if(e.data.dkIntro==="end")weg("");if(e.data.dkIntro==="buy")weg("buy")};
  addEventListener("message",h);d.append(f);document.body.append(d)}
</script>`;
 fs.writeFileSync(path.join(__dirname,'startseite.html'),`<template id="st-css"><style>${css}</style></template>\n<template id="st-voll">${out[0]}</template>\n<template id="st-demo">${out[1]}</template>\n<template id="st-ab">${ab}</template>\n<template id="st-ab2">${ab2}</template>\n${spiel}\n`);
 await b.close()})()
