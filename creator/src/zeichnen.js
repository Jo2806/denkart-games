// One drawing, three outputs: a page is a list of simple shapes in mm. The screen (canvas), the PDF and the print window (SVG) draw the same list,
// so the preview is exactly what is printed. y points down, the origin is the top left corner of the page.
// J and K: Noto Sans, regular and bold, for Japanese and Korean (schrift-ja.js, schrift-ko.js, loaded only in these languages).
// Geist and Outfit have no such characters, so tx splits a text where the font changes. fuer: the font that has the character c
const CJK={R:"J",M:"K",B:"K",S:"K",O:"K"},fuer=(c,f)=>FONT[f].m[c]?f:FONT.J&&FONT[CJK[f]].m[c]?CJK[f]:f,zm=(c,f)=>{const m=FONT[f].m;return m[c]||FONT.J&&FONT[CJK[f]].m[c]||m["?"]};
for(const k in FONT)for(const c of"\u00a0\u202f")FONT[k].m[c]=FONT[k].m[" "]; // spaces that do not break a line
const TW=(s,z,f)=>{let w=0;for(const c of s)w+=zm(c,f||"R")[1];return w*z/1000};
class Zeichnung{
  constructor(){this.o=[];this.x=0;this.y=0;this.s=1}
  // draw f with its own origin and scale; at: in the units of the current drawing
  at(x,y,f,s){const a=[this.x,this.y,this.s];this.x+=x*this.s;this.y+=y*this.s;if(s)this.s*=s;f(this);[this.x,this.y,this.s]=a}
  p(x,y){return[this.x+x*this.s,this.y+y*this.s]}
  ln(x1,y1,x2,y2,w,c,d){const a=this.p(x1,y1),b=this.p(x2,y2);this.o.push(["l",a[0],a[1],b[0],b[1],Math.max(.07,(w||.02)*this.s),c||"#111111",d?d.map(v=>v*this.s):0])}
  re(x,y,w,h,o={}){const a=this.p(x,y);this.o.push(["r",a[0],a[1],w*this.s,h*this.s,o.f||0,o.s||0,Math.max(.07,(o.w||.02)*this.s),(o.r||0)*this.s,o.d?o.d.map(v=>v*this.s):0,o.a])}
  ci(x,y,r,o={}){const a=this.p(x,y);this.o.push(["c",a[0],a[1],r*this.s,o.f||0,o.s||0,Math.max(.07,(o.w||.02)*this.s),o.d?o.d.map(v=>v*this.s):0,o.a])}
  po(P,o={}){this.o.push(["p",P.map(q=>this.p(q[0],q[1])),o.f||0,o.s||0,Math.max(.07,(o.w||.02)*this.s),o.open?1:0,o.a,o.cap])}
  // text, vertically centred on y (cap height of Geist = 0.71); base: y is the baseline; f: font (S and O are Outfit, for headings)
  tx(x,y,t,z,o={}){const f=o.f||(o.b?"B":o.m?"M":"R"),Z=z*this.s,T=String(t).replace(/[\u00a0\u202f]/g," "),w=TW(T,Z,f)+(o.ls||0)*Z*(T.length-1),a=this.p(x,y),Y=a[1]+(o.base?0:Z*.355);let X=a[0]-(o.a==="s"?0:o.a==="e"?w:w/2),r="",g=f;
    const zu=()=>{if(r)this.o.push(["t",X,Y,r,Z,g,o.c||"#111111",(o.ls||0)*Z]);X+=TW(r,Z,f);r=""};for(const c of T){const h=FONT.J?fuer(c,f):f;if(h!==g){zu();g=h}r+=c}zu()}
  // f drawn turned, slanted or squeezed: the point u,v of f lies at x+a*u+c*v, y+b*u+d*v
  mat([a,b,c,d],x,y,f){const q=this.p(x,y),k=this.s,o=[this.x,this.y,this.s];this.o.push(["[",a*k,b*k,c*k,d*k,q[0],q[1]]);this.x=this.y=0;this.s=1;f(this);[this.x,this.y,this.s]=o;this.o.push(["]"])}
  // clip everything f draws to a rectangle
  clip(x,y,w,h,f){const a=this.p(x,y);this.o.push(["(",a[0],a[1],w*this.s,h*this.s]);f(this);this.o.push([")"])}
}
// Lines of a text in a column of width w
function wrap(t,z,w,f){const L=[];let l="";for(let[p,s]of stuecke(t)){
    // a Japanese piece wider than the column is cut, but no line begins with a small sign or a closing one
    if(TW(p,z,f)>w&&/[\u3040-\u30ff\u4e00-\u9fff]/.test(p)){if(l){L.push(l);l=""}let C=[...p];while(TW(C.join(""),z,f)>w){let i=1;while(i<C.length&&TW(C.slice(0,i+1).join(""),z,f)<=w)i++;while(i>1&&/[ぁぃぅぇぉっゃゅょァィゥェォッャュョー、。！？」）]/.test(C[i]))i--;L.push(C.splice(0,i).join(""))}p=C.join("")}
    const n=l+(l?s:"")+p;if(l&&TW(n,z,f)>w){L.push(l);l=p}else l=n}if(l)L.push(l);return L}
// The pieces of a text that stay in one line, each with what stands before it. Japanese has no spaces: there a line may end after a word with
// its endings (words in Hiragana belong to the one before), but not before a closing sign or after an opening one
const WORTE=(()=>{try{return new Intl.Segmenter("ja",{granularity:"word"})}catch(e){return null}})(),SK=new Map();
function stuecke(t){if(!/[\u3040-\u30ff\u4e00-\u9fff]/.test(t))return t.split(" ").map(p=>[p," "]);if(SK.has(t))return SK.get(t);const L=[];for(const q of t.split(" ")){let s=" ",auf=false;for(const p of WORTE?[...WORTE.segment(q)].map(x=>x.segment):[...q]){const k=L[L.length-1];
    if(s===""&&k&&(auf||/^[\u3040-\u309f]+$/.test(p)&&!/[、。！？]$/.test(k[0])||/^[\u30fc、。，．・：；！？!?,.:;)）\]」』】〉》”’…〜%％]+$/.test(p)||/[0-9A-Za-z×]$/.test(k[0])))k[0]+=p;else L.push([p,s]);s="";auf=/[(（\[「『【〈《“‘]$/.test(p)}}
  if(SK.size>3000)SK.clear();SK.set(t,L);return L}
function para(G,x,y,t,z,w,o={}){const L=wrap(t,z,w,o.b?"B":"R");L.forEach((l,i)=>G.tx(x,y+i*z*(o.lh||1.42),l,z,{...o,a:"s",base:1}));return y+L.length*z*(o.lh||1.42)}
// ---- Screen ----
const CF={R:"400",M:"500",B:"700",S:"600",O:"700",J:"400",K:"700"},CN={S:"OutfitB",O:"OutfitB",J:"CJKB",K:"CJKB"};
function malen(ctx,ops,k){ // k: pixels per mm
  ctx.lineJoin="miter";
  const path=o=>{const r=Math.min(o[8],o[3]/2,o[4]/2)*k;ctx.beginPath();r?ctx.roundRect(o[1]*k,o[2]*k,o[3]*k,o[4]*k,r):ctx.rect(o[1]*k,o[2]*k,o[3]*k,o[4]*k)};
  const fs=(f,s,w,d,a)=>{if(a!=null)ctx.globalAlpha=a;if(f){ctx.fillStyle=f;ctx.fill()}if(s){ctx.strokeStyle=s;ctx.lineWidth=Math.max(.35,w*k);ctx.setLineDash(d?d.map(v=>v*k):[]);ctx.stroke();if(d)ctx.setLineDash([])}if(a!=null)ctx.globalAlpha=1};
  for(const o of ops)switch(o[0]){
    case"l":ctx.beginPath();ctx.lineCap=o[7]?"butt":"round";ctx.moveTo(o[1]*k,o[2]*k);ctx.lineTo(o[3]*k,o[4]*k);fs(0,o[6],o[5],o[7]);break;
    case"r":path(o);fs(o[5],o[6],o[7],o[9],o[10]);break;
    case"c":ctx.beginPath();ctx.arc(o[1]*k,o[2]*k,Math.max(0,o[3]*k),0,7);fs(o[4],o[5],o[6],o[7],o[8]);break;
    case"p":ctx.beginPath();o[1].forEach((q,i)=>i?ctx.lineTo(q[0]*k,q[1]*k):ctx.moveTo(q[0]*k,q[1]*k));if(!o[5])ctx.closePath();ctx.lineCap=o[7]?"round":"butt";ctx.lineJoin="round";fs(o[2],o[3],o[4],0,o[6]);ctx.lineJoin="miter";break;
    case"t":ctx.fillStyle=o[6];ctx.font=CF[o[5]]+" "+(o[4]*k).toFixed(3)+"px "+(CN[o[5]]||"GeistB");ctx.textBaseline="alphabetic";ctx.textAlign="left";if(o[7]){let x=o[1];for(const c of o[3]){ctx.fillText(c,x*k,o[2]*k);x+=TW(c,o[4],o[5])+o[7]}}else ctx.fillText(o[3],o[1]*k,o[2]*k);break;
    case"(":ctx.save();ctx.beginPath();ctx.rect(o[1]*k,o[2]*k,o[3]*k,o[4]*k);ctx.clip();break;
    case"[":ctx.save();ctx.transform(o[1],o[2],o[3],o[4],o[5]*k,o[6]*k);break;
    case"]":case")":ctx.restore()}}
// ---- Print window ---- (id: start of the names of the clips, unique in the document)
function alsSvg(ops,id){let n=0;const e=t=>String(t).replace(/[&<>"]/g,c=>`&#${c.charCodeAt(0)};`),r=v=>+v.toFixed(3),
  fs=(f,s,w,d,a)=>` fill="${f||"none"}"${s?` stroke="${s}" stroke-width="${r(w)}"${d?` stroke-dasharray="${d.map(r).join(" ")}"`:""}`:' stroke="none"'}${a!=null?` opacity="${a}"`:""}`;
  return ops.map(o=>{switch(o[0]){
    case"l":return`<path d="M${r(o[1])} ${r(o[2])}L${r(o[3])} ${r(o[4])}"${fs(0,o[6],o[5],o[7])} stroke-linecap="${o[7]?"butt":"round"}"/>`;
    case"r":return`<rect x="${r(o[1])}" y="${r(o[2])}" width="${r(o[3])}" height="${r(o[4])}" rx="${r(Math.min(o[8],o[3]/2,o[4]/2))}"${fs(o[5],o[6],o[7],o[9],o[10])} stroke-linejoin="miter"/>`;
    case"c":return`<circle cx="${r(o[1])}" cy="${r(o[2])}" r="${r(Math.max(0,o[3]))}"${fs(o[4],o[5],o[6],o[7],o[8])}/>`;
    case"p":return`<path d="M${o[1].map(q=>r(q[0])+" "+r(q[1])).join("L")}${o[5]?"":"Z"}"${fs(o[2],o[3],o[4],0,o[6])} stroke-linecap="${o[7]?"round":"butt"}" stroke-linejoin="round"/>`;
    case"t":{let x=o[1];const X=o[7]?[...o[3]].map(c=>{const v=r(x);x+=TW(c,o[4],o[5])+o[7];return v}).join(" "):r(x);return`<text x="${X}" y="${r(o[2])}" fill="${o[6]}" stroke="none" xml:space="preserve" style="font:${CF[o[5]]} ${r(o[4])}px ${CN[o[5]]||"GeistB"};letter-spacing:0">${e(o[3])}</text>`}
    case"(":n++;return`<clipPath id="${id}-${n}"><rect x="${r(o[1])}" y="${r(o[2])}" width="${r(o[3])}" height="${r(o[4])}"/></clipPath><g clip-path="url(#${id}-${n})">`;
    case"[":return`<g transform="matrix(${o.slice(1,5).map(v=>+v.toFixed(5)).join(" ")} ${r(o[5])} ${r(o[6])})">`;
    case"]":case")":return"</g>"}return""}).join("")}
