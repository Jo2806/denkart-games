// Shiki: like Wordle, "Hüpfende Zeichen". Die Zeichen der gelösten Gleichung hüpfen nacheinander in die Höhe.
// With two or four equations the solved row of every board hops
const root=()=>$("board").parentNode,here=()=>{const r=rows;return()=>rows===r&&!$("game").hidden};
const wT=()=>{const M=q(".mb");return M.length?M.flatMap(b=>[...b.querySelectorAll(".row.done")].slice(-1)).flatMap(r=>[...r.querySelectorAll(".t")]).map((e,i)=>({e,i:i%N,...box(e)})):cells(".row.done .t").slice(-N).map((c,i)=>({...c,i}))};
const make=()=>{const T=wT();return wave(T,c=>c.i/N,{span:700,len:620,f(c,u){const b=u<.6?bump(u/.6):-.18*bump((u-.6)/.4);mv(c.e,{y:-c.h*.42*b,sy:1+.06*b,oy:1})}})};
