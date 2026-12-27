// Zehnerpaare: "Perfekte Zehn". An jeder Verbindung taucht kurz eine kleine 10 auf, ein Paar nach dem anderen.
const prs=()=>{const L=q("g.tl").map((e,i)=>({e,p:poly(ptsOf(e.querySelector("path"),5))}));L.forEach(o=>{o.m=o.p.at(o.p.n/2)});return L};
const make=()=>{const L=prs(),fs=P.t>99?11:14,D=Math.min(120,1900/L.length);return{d:600+L.length*D+900,f(t){L.forEach((o,i)=>{const u=(t-500-i*D)/800,b=bump(u);if(b<=0)return;line(o.p.P,3.4,b,K.h);const k=cl(b*1.5);dot(o.m[0],o.m[1]-6*u,14*k,1,K.g);text(String(P.t),o.m[0],o.m[1]-6*u+.5,fs*k,1,K.l?"#fff":K.bg)})}}};
