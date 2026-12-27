// Zielzahl: "Der Rechenweg". Deine Rechnung leuchtet Zeile für Zeile auf, das letzte Ergebnis fliegt ins Ziel.
// S: the lines (or, with "Zeichen setzen", the numbers and signs), F: which result flies to which target
const txt=e=>{const r=document.createRange(),n=[...e.childNodes].find(c=>c.nodeType===3);r.selectNodeContents(n||e);return{e,...box({getBoundingClientRect:()=>r.getBoundingClientRect()}),s:e.textContent.trim().replace(/^= /,"")}};
const kz=()=>{const Z=q(".zg .ok").map(e=>({e,...box(e),n:txt(e.querySelector("b"))}));
  if(P.sg){const S=q(".zr .n,.zr button").map(v=>({v,...box(v)}));return{Z,S,F:q(".zr em").map((e,i)=>({a:txt(e),z:Z[i]||Z[0]})),D:Math.min(240,1700/S.length)}}
  const zp=q(".zp button").map(b=>({v:b.querySelector(".v"),...box(b)})).filter(s=>s.v).map(s=>({...s,a:txt(s.v),line:1})),F=[];Z.forEach(z=>{const s=[...zp].reverse().find(s=>s.a.s===z.n.s);if(s)F.push({a:s.a,z})});return{Z,S:zp,F,D:Math.min(360,1900/zp.length)}};
const make=()=>{const{S,F,D}=kz(),e=S.length*D;return{d:e+1500+(F.length-1)*200,f(t){S.forEach((s,i)=>{const b=bump((t-i*D)/560);if(s.line)rr(s.x+2,s.y,s.w-4,s.h,8,b*.28);else rr(s.x,s.y,s.w,s.h,s.v.tagName==="BUTTON"?s.h/2:12,b*.35);mv(s.v,s.line?{s:1+.25*b,ox:s.a.w/2/s.v.offsetWidth}:{s:1+.14*b})});
  F.forEach(({a,z},i)=>{const o=t-e-i*200,u=o/620,n=z.n,p=(o-560)/700,b=bump(p);if(u>0&&u<1){const k=io(u);text(a.s,mix(a.cx,n.cx,k),mix(a.cy,n.cy,k),mix(a.h*.8,n.h*.8,k),cl((1-u)*5),K.h)}mv(z.e,{s:1+.035*b});rr(z.x,z.y,z.w,z.h,14,b,K.h,3);glow(n.cx,n.cy,z.h*.9,b*.5)})}}};
