// Nonogramm: "Glanz". Wenn das Mosaik fertig ist, zieht ein Lichtstreif schräg über die Steinchen.
// Ist das Bild nicht geladen (kein Internet), läuft er über die gelösten Kästchen, und sie hüpfen dabei.
const pic=()=>E.B.querySelector(".npc canvas");
const shine=c=>{const b=box(c),o=document.createElement("canvas");o.width=c.width;o.height=c.height;return{d:2900,f(t){const u=io((t-800)/1500);if(t<800||t>2450)return;const g=o.getContext("2d");g.globalCompositeOperation="copy";g.drawImage(c,0,0);g.globalCompositeOperation="source-in";const p=mix(-.25,1.25,u),h=g.createLinearGradient(0,0,o.width,o.height);[[-.2,0],[-.04,.75],[.04,.75],[.2,0]].forEach(([d,a])=>h.addColorStop(cl(p+d),`rgba(255,255,255,${p+d<0||p+d>1?0:a})`));g.fillStyle=h;g.fillRect(0,0,o.width,o.height);E.x.drawImage(o,b.x,b.y,b.w,b.h)}}};
const hop=()=>{const I=cells(".npc svg>*"),b=box(E.B.querySelector(".npc")),w=wave(I,i=>((i.cx-b.x)/b.w+(i.cy-b.y)/b.h)/2,{span:1700,len:600,rest:600,f(i,u,r){const p=bump(u);i.g=i.g||W(i.e);mv(i.g,{s:1+.18*p});if(r>0&&r<1)rr(i.x,i.y,i.w,i.h,i.w*.2,p*.65,WH)}});return{d:2900,f(t){if(!pic())w.f(t)}}};
const make=()=>{const c=pic();return c?shine(c):hop()};
