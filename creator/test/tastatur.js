// Imitates the iPhone keyboard: visualViewport gets lower, and iOS pushes the page up on every key
// node tastatur.js /path/to/creator.html (default: ../creator.html)
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let bad=0;
const run=async(w,h,kb,app,lang,old)=>{const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true,serviceWorkers:'block'}),p=await c.newPage(),er=[];p.setDefaultTimeout(6000);p.on('pageerror',e=>er.push(e.message));
await p.addInitScript(([lang,app])=>{for(const[k,v]of Object.entries({'dk-voll':'1','dk-lang':lang,'lc-buch-hilfe':'1'}))localStorage.setItem(k,v);if(!localStorage.getItem('lc-buch'))localStorage.setItem('lc-wahl',JSON.stringify({g:['sudoku','bruecken','akari'],h:true,n:1}));if(app)Object.defineProperty(navigator,'standalone',{get:()=>true});
 const V=new EventTarget();V.scale=1;V.kb=0;V.offsetTop=0;V.width=innerWidth;Object.defineProperty(V,'height',{get:()=>document.documentElement.clientHeight-V.kb});Object.defineProperty(window,'visualViewport',{value:V});
 const st=window.scrollTo.bind(window);window.scrollTo=function(x,y){if(y===0&&!window.zaeh)V.offsetTop=0;st(x,y)};
 // iOS pushes only when the field is not well inside the visible part
 window.schub=()=>{const r=document.activeElement.getBoundingClientRect(),v=V.offsetTop+V.height;if(window.zaeh||r.bottom>v-10){V.offsetTop=Math.min(V.kb,V.offsetTop+160);V.dispatchEvent(new Event('scroll'))}};
 window.kbd=n=>{V.kb=n;if(!n)V.offsetTop=0;V.dispatchEvent(new Event('resize'));if(n)schub()}},[lang,app]);
await p.goto('file://'+(process.argv[2]||require('path').join(__dirname,'../creator.html'))+'#format');await p.waitForFunction(()=>document.querySelector('main h1'));
await p.evaluate(()=>geh(4));await p.waitForTimeout(500);
const vis=()=>p.evaluate(()=>{const o=visualViewport.offsetTop,H=visualViewport.height,m=document.querySelector('main').getBoundingClientRect(),q=e=>{const r=e.getBoundingClientRect();return r.top-o>=Math.max(0,m.top-o)-1&&r.bottom-o<=Math.min(H,m.bottom-o)+1};return{t:q($("#titel")),u:q($("#unter")),b:$("#band").offsetHeight?q($("#band")):null,off:o,mh:Math.round(m.height),y:Math.round($("#titel").getBoundingClientRect().top-o)}});
const out=[];const ck=async(n,f)=>{const v=await vis();const ok=f(v);if(!ok)bad++;out.push((ok?'ok ':'BAD ')+n+JSON.stringify(v))};
await p.tap('#titel');await p.evaluate(k=>kbd(k),kb);await p.waitForTimeout(850);await ck('titel ',v=>v.t&&v.off===0);const y0=(await vis()).y;
if(!old)await p.screenshot({path:`/tmp/kb-${w}-${lang}.png`,clip:{x:0,y:0,width:w,height:h-kb}});
await p.keyboard.type('Mein Buch',{delay:30});await p.keyboard.press('Backspace');await p.evaluate(()=>schub());await p.waitForTimeout(850);await ck('edit  ',v=>v.t&&v.y===y0);
await p.evaluate(()=>$("#unter").focus());await p.evaluate(()=>schub());await p.keyboard.type('abc');await p.waitForTimeout(850);await ck('unter ',v=>v.u&&v.off===0);
await p.evaluate(()=>{zaeh=true;schub()});await p.waitForTimeout(850);await ck('zaeh  ',v=>v.u);await p.evaluate(()=>{zaeh=false});
await p.keyboard.press('Enter');await p.evaluate(()=>kbd(0));await p.waitForTimeout(850);
const z=await p.evaluate(()=>({k:document.documentElement.className,s:$("#app").style.cssText,h:$("#app").offsetHeight-innerHeight,f:document.querySelector('footer').offsetHeight,t:[B.cover.titel,B.cover.unter]}));if(z.h||!z.f||/tipp/.test(z.k)||er.length)bad++;out.push('zu '+JSON.stringify(z)+er);
if(await p.evaluate(()=>!$("#band").offsetHeight))await p.evaluate(()=>{const e=$("#band").closest('details');if(e)e.open=true;else document.querySelector('[data-mehr]')?.click()});
await p.waitForTimeout(400);await p.evaluate(()=>$("#band").focus({preventScroll:true}));await p.evaluate(k=>kbd(k),kb);await p.waitForTimeout(850);await ck('band  ',v=>v.b);
console.log(w,h,lang,'\n  '+out.join('\n  '));await c.close()};
await Promise.all([[375,647,304,true,'fr'],[390,844,380,true,'de'],[430,932,390,true,'ja'],[390,664,336,false,'es'],[1180,820,400,true,'de'],[320,548,297,true,'de']].map(a=>run(...a).catch(e=>{bad++;console.log(a,e.message.slice(0,300))})));
console.log('bad',bad);await b.close()})()
