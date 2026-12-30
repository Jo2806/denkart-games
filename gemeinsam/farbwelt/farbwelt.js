<script>
// ---- Themes (Jo, 2026-12-26): from gemeinsam/farbwelt/, put in by einbauen.py. Do not change it here ----
// Every page is written in black and gold (Anthrazit) with the modes Dunkel, Hell (lt) and Kontrast (hc). Another theme maps every color of the
// page to its own world, before the first paint: the style sheets once at the start, colors that a script writes (fill, stroke, style) as they
// appear. So a game needs nothing of its own for a theme. In Anthrazit and in Kontrast Hell nothing is mapped and nothing is watched.
// Storage: dk-thm = theme (missing: titan, the default since 2026-12-30), dk-th = dark | light | contrast as before, dk-hcd = "1" Kontrast in Dunkel,
// dk-tn = "1" this device was already set to the new default
const DKF=(()=>{const W=window,D=document,R=D.documentElement,get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
// n, nc: hue and chroma of the surfaces, a, ac, al: the accent in Dunkel (hue, chroma, lightness), g, gc, gl: the accent in Hell, w: tint of the light page,
// dk: lighter surfaces in Dunkel, nl: hue of the surfaces in Hell. Hues in OKLCH
const T={saphir:{n:262,nc:.052,a:262,ac:.115,al:-.02,g:262,gc:.13,gl:.40,w:.012},smaragd:{n:168,nc:.036,a:88,ac:.095,al:.02,g:160,gc:.085,gl:.36,w:.010},
  amethyst:{n:305,nc:.050,a:315,ac:.110,al:.01,g:308,gc:.13,gl:.41,w:.011},petrol:{n:215,nc:.040,a:190,ac:.095,al:.03,g:215,gc:.080,gl:.40,w:.011},
  espresso:{n:48,nc:.026,a:86,ac:.100,al:.03,g:62,gc:.062,gl:.34,w:.010,nl:78},titan:{n:245,nc:.009,a:245,ac:.080,al:-.01,g:248,gc:.085,gl:.42,w:.004,dk:.035}};
// Order in the settings (Jo, 2026-12-27; Titan first since 2026-12-30). The first one is the default
const LIST=["titan","anthrazit","saphir","smaragd","amethyst","petrol","espresso","kontrast"];
// OKLab, so a color keeps its lightness when the hue changes
const lin=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4,gam=c=>c<=.0031308?12.92*c:1.055*c**(1/2.4)-.055,PI=Math.PI/180;
function ok([r,g,b]){[r,g,b]=[r,g,b].map(x=>lin(x/255));const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b),
  A=1.9779984951*l-2.428592205*m+.4505937099*s,B=.0259040371*l+.7827717662*m-.808675766*s;return[.2104542553*l+.793617785*m-.0040720468*s,Math.hypot(A,B),(Math.atan2(B,A)/PI+360)%360]}
function rgb(L,C,h){for(;;C*=.96){const a=C*Math.cos(h*PI),b=C*Math.sin(h*PI),l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3,
  o=[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s];
  if(!(C>=.002)||o.every(x=>x>-.001&&x<1.001))return o.map(x=>Math.round(255*Math.min(1,Math.max(0,gam(Math.max(0,x))))))}}
const hex=a=>"#"+a.map(x=>x.toString(16).padStart(2,"0")).join(""),num=h=>{let x=h.slice(1);if(x.length===3)x=[...x].map(c=>c+c).join("");return[0,2,4].map(i=>parseInt(x.slice(i,i+2),16))};
// The helps (selected cell, row and column, same digit, note keys) take the tone of the theme
const HELP=new Set("#24303d #2b3846 #355270 #3b5b7c #2f4257 #40658c #4d78a3 #e0eaf6 #cfdded #a9c9ed #98bce4 #cbdff5 #8fb7e3 #3a70ab #e4f0ff #10294a".split(" "));
// Always the same: right (green) and almost right (ochre) in Wordle, the yellow of Kontrast. Red is never mapped, so wrong stays red
const KEEP=new Set("#4f7a5a #4e9a5f #a98a3f #c9a133 #ffc400 #ffd60a #fff4c2 #000000 #e8b21e".split(" "));
// Colors of a motif, by the name of the variable: pictures (Hanjie), packets, stars, water; and gold, silver and bronze of the high score lists (bl-1 to bl-3), see MED
const PG=(/([a-z]+)\.html$/.exec(location.pathname)||[])[1]||"",FIX=PG==="paketto"?/^--(k[0-9x]|ck|wa|bl-[123]x?)$/:/^--(c-[a-z]+|g[0-9]|ck|wa|bl-[123]x?)$/;
// Variables whose blue is a mark with a name in the rules (Zehnerpaare: "Blau sind alle Zahlen, die dazu passen"), not a help
const OWN=/^--tp[lvt]$/;
function map(t,lt,c,mark){const h0=hex(c);if(KEEP.has(h0))return null;const[L,C,H]=ok(c);
  if(!mark&&HELP.has(h0))return lt?rgb(L,C*(t.nl?.6:.95),t.nl||t.n):rgb(L,Math.max(C*(t.nl?.8:.95),Math.max(.024,t.nc*1.3)),L>.5&&t.nl?92:t.n);
  // Dark red would look like the brown of Espresso in Hell
  if(lt&&t.nl&&h0==="#7c1f17")return[184,32,24];
  const X=lt?t.g:t.a,near=(h,w)=>Math.abs((X-h+540)%360-180)<w;
  // Second colors of the game types: whoever comes too close to the accent moves away. Violet turns gold, blue turns turquoise (Petrol in Hell: gold), also for people who hardly tell red from green
  const lila=near(311,12);
  if(!lt&&L>.85&&C>.02&&C<=.045&&H>=215&&H<290&&(lila||near(250,45)&&!near(190,12)))return rgb(L,Math.max(C,.05),190);
  if(C>.13&&H>60&&H<75)return null;
  const gold=()=>lt?rgb(L>.8?L:L+.05,Math.min(C,L>.8?.06:.13),90):rgb(L+.04,Math.max(.10,C),82);
  if(C>.04&&H>=280&&H<325){if(near(300,58)||!lt&&near(190,12))return gold()}
  else if(C>.045&&H>=215&&H<280){if(lila||near(250,45))return near(215,12)&&lt?gold():lt?rgb(L>.8?L:L+.02,L>.8?C:Math.max(C*.8,.09),188):rgb(L+.03,Math.max(C,.1),190);if(near(190,12))return rgb(L,Math.max(C,.1),260)}
  // Smaragd in Hell: "right" gets a fresher green, so it does not look like an own entry
  if(lt&&t.g===160&&C>.05&&H>125&&H<178&&L<.75)return rgb(Math.max(L,.58),.16,136);
  const warm=H>60&&H<108&&C>.022,neu=C<.022;if(!warm&&!neu)return null;
  if(!lt){if(neu){if(L>.995)return null;return rgb(L<.2?L+.04+(t.dk||0):L<.5?L+.012+(t.dk||0):L,L<.5?t.nc*Math.min(1,.75+L*.8):L<.8?t.nc*.45:.010,L<.8?t.n:t.a)}
    if(L<.36&&Math.abs(t.a-t.n)<40)return rgb(L+.06,Math.max(t.nc*1.35,.03),t.n);if(L<.36)return rgb(L+.045,Math.min(t.ac,.034),t.a);return rgb(Math.min(.97,L+t.al),t.ac*Math.min(1.15,C/.075),t.a)}
  if(h0==="#d6b565"||h0==="#c79f3f"||h0==="#c9a447")return rgb(t.gl,t.gc,t.g);if(h0==="#2a2210")return[255,255,255];
  if(neu)return L>.995?null:rgb(L,L>.9?t.w:L>.6?.02:.03,t.nl||t.n);
  if(L>.9)return rgb(.945,.028,t.g);return rgb(L>.6?L-.1:C<.062&&L>.5?L+.03:Math.min(L,t.nl?.42:.47),t.gc*(L>.6?.8:C<.062?.45:1),t.g)}
// By the name of a variable: the soft bubble that points to the "?" (hb); given cells of a solved board (wg), which carry light digits in Hell; the flash of a finished row (fl), three marks that need their own way in blue themes
function mapVar(t,lt,n,c){if(FIX.test(n))return null;if(/^--(fb|nb|mk)$/.test(n)&&Math.abs((lt?t.g:t.a)-255)<20){const o=ok(c);return rgb(o[0],o[1],305)}
  // Fulfilled numbers beside the board (Schiffe): small, so darker than the fresh green of a mark
  if(n==="--okn"&&lt&&t.g===160)return rgb(.42,.12,148);
  if(n==="--hb"&&lt)return rgb(.89,.032,t.g);if(n==="--wg"&&lt)return rgb(t.gl+.13,t.gc*.8,t.g);if(n==="--fl")return lt?rgb(.90,.085,t.nl?205:88):rgb(.43,.075,t.nl?205:82);return map(t,lt,c,OWN.test(n))}
const CX=/(--[\w-]+):\s*(#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3})(?=\s*[;}])|(#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3})(?![\w-])|(rgba?\()(\d+),\s*(\d+),\s*(\d+)/g;
let M=new Map(),SRC=new Set(),OUT=new Set();// M: what each color became; SRC, OUT: colors of the page before and after, so nothing is mapped twice
function one(t,lt,h,n){h=h.toLowerCase();const k=(n&&(FIX.test(n)||/^--(fb|nb|mk|fl|wg|hb|okn|tp[lvt])$/.test(n))?n:"")+h;if(!M.has(k)){const o=k===h?map(t,lt,num(h)):mapVar(t,lt,n,num(h));M.set(k,o?hex(o):h)}return M.get(k)}
// A style sheet. #abc can also be the id in a selector: then a { follows before any ; or }
function sheet(s,t,lt){return s.replace(/var\(--bg\) url\("data:[^"]*"\)/g,"var(--bg)").replace(CX,(m,n,h,x,f,r,g,b,at,all)=>{
  if(n){const o=one(t,lt,h,n);SRC.add(h.toLowerCase());OUT.add(o);return n+":"+o}
  if(x){if(/^#[a-f]+$/i.test(x)&&/^[^;}]*\{/.test(all.slice(at,at+400)))return m;const o=one(t,lt,x);SRC.add(x.toLowerCase());OUT.add(o);return o}
  // The ochre of Wordle and Shiki, see-through: a tint of the accent in the other games
  let h0=hex([+r,+g,+b]);if(h0==="#c9a133"&&PG!=="wordle"&&PG!=="shiki")h0="#b38a2c";const o=one(t,lt,h0);return o===h0?m:f+num(o)})}
// Kontrast in Dunkel: the rules of hc turned round. Black on yellow stays black, dark colors become light ones, pale tints dark ones
const KV=new Set("s-mx smt oct not-x mt gs-mx bl-mx bl-1 bl-1x bl-2 bl-2x bl-3 bl-3x dmx wt gt sx-1t sx-2t".split(" ").map(x=>"--"+x));
const HM={"#000":"#fff","#000000":"#ffffff","#fff":"#000","#ffffff":"#000000","#fff4c2":"#3a3000","#a4493d":"#ff8a7a","#b3402f":"#ff8a7a","#0b3d91":"#8fc3ff","#d6e6ff":"#10294a","#bdd5fa":"#1b3f70","#e6e6e6":"#1c1c1c","#d6d6d6":"#000","#2b2b2b":"#dedede","#555":"#bbb","#767676":"#8a8a8a","#8a8a8a":"#8a8a8a","#9a9a9a":"#777","#c4c4c4":"#4a4a4a","#e4e4e4":"#1c1c1c","#dcdcdc":"#2a2a2a","#6e0f08":"#ff8a7a"};
function turn(h,n){h=h.toLowerCase();if(n==="--gc"||n==="--wg"||n==="--ok"&&/^(index)?$/.test(PG)||/^#(ffd60a|ffc400|fff3b0)$/.test(h))return h;const[L,C,H]=ok(num(h));if(/^--(sm|smg|sl|sls|ar|arg)$/.test(n)&&!HM[h]&&L<.7)return h;if(HM[h])return HM[h];if(C>.05&&H>55&&H<100&&L<.7)return"#ffd60a";
  if(C<.02)return hex(rgb(Math.max(0,Math.min(1,1.12-L)),0,0));if(L>.84)return hex(rgb(.30,Math.min(.09,C*1.6),H));return L<.7?hex(rgb(H<48?.76:.80,Math.min(.14,C),H)):h}
const YE=/^--(gold|sel|gs-g|gs-ln|dmg|dmm|br|cgs|sr|bl-f|bl-onb|bl-onx|a2|gw1)$/;
// A softer yellow than in Hell (Jo: too glaring on black)
const SY=s=>s.replace(/#ffd60a/gi,"#f0cd62").replace(/#ffc400/gi,"#ecba45");
function hcd(s){return s.replace(/([^{}]*)\{([^{}]*)\}/g,(m,sel,body)=>{if(!/\.hc\b/.test(sel.replace(/:not\(\.hc\)/g,"")))return m;const y=/background[^;]*(#ffd60a|--gs-m\b|--main|--gold\b)/.test(body)&&!/^\s*--/.test(body)||/(\.m-|\.dt\.|\bi\.|\.s-)[cp]\b/.test(sel);
  return sel+"{"+SY(body.split(";").map(d=>{const i=d.indexOf(":"),p=d.slice(0,i).trim();if(KV.has(p)||y&&p==="color")return d;if(YE.test(p))return p+":#ffd60a";if(p==="color-scheme")return p+":dark";return d.replace(/#[0-9a-fA-F]{3,6}\b/g,h=>turn(h,p))}).join(";"))+"}"})}
// Gold, silver and bronze of the high score lists: a little cooler or warmer in each theme, so that they go with it, but always clearly these three metals (Jo, 2026-12-27). First Dunkel, then Hell
const MED={saphir:["#d6c38c","#b3bccd","#b5815e","#d3b568","#b1bbcc","#b9835c"],smaragd:["#cdb06a","#b3bfb8","#b37f4a","#cfae58","#b0bcb5","#b57e48"],amethyst:["#d8bd88","#c0bbc9","#b98063","#d4b26a","#bfbac7","#bb8161"],petrol:["#d3c083","#aec1c4","#b68059","#d0b362","#afbfc3","#b98256"],espresso:["#d8b56a","#c6beb2","#c08050","#d2a84e","#bdb5a9","#bb7a48"],titan:["#d2c290","#b9c2cc","#b18463","#d2b872","#b2bcc7","#b8865f"],kontrast:["#f0cd62","#d4d4d4","#c98450"]};
const medals=(t,l)=>{const m=(MED[t]||[]).slice(l?3:0);return m.length?"html:root{"+m.slice(0,3).map((c,i)=>"--bl-"+(i+1)+":"+c+"!important;--bl-"+(i+1)+"x:#1b1c1e!important").join(";")+"}":""};
// The red keys that end a game ("Spiel beenden", "Spiel abbrechen"): a red that goes with the theme (Jo, 2026-12-27). First Dunkel, then Hell. Red for wrong is not touched
const END={saphir:["#97405a","#ad2f4d"],smaragd:["#96433f","#ab3a30"],amethyst:["#9e3b5e","#a92a54"],petrol:["#9c4650","#b0383f"],espresso:["#a53d33","#b5352a"],titan:["#8f4555","#a5384c"],kontrast:["#b3322a","#b3322a"]};
const ending=(t,l)=>END[t]?"html:root .main.dng{background:"+END[t][l?1:0]+"!important;color:#fff!important"+(t==="kontrast"&&l?";border-color:#000!important":"")+"}":"";
// Chosen keys as in Anthrazit: a tool is filled, a color or a digit gets a frame
const HCX="html.hc .main.dng{background:#b3322a;color:#fff}.r.hc .day{background:#3a3000;border-color:#f0cd62}.r.hc .day .rib{background:#f0cd62;color:#000}html.hc #toast.hn-t{--hi:#000}html.hc{--c-rot:#ff4a3f;--c-gruen:#3fc46a;--c-blau:#4aa3ff;--c-lila:#b18aff;--c-braun:#b87333;--c-hell:#fff;--c-grau:#8a8a8a;--c-xg:#000}html.hc .is.ok:not(.c1):not(.cm) text{fill:#000}html.hc #board .t:is(.m-c,.m-h),html.hc .k:is(.s-c,.s-h,.s-m,.s-hm){color:#fff}html.hc #board .t.m-p,html.hc #demo .dt.p,html.hc .k:is(.s-p,.s-pm){color:#000}html.hc{--okn:#7fe39a;--okt:#5fd08040}html.hc .kt.k1{fill:#000}html.hc:not(#x) .pb.on:not([data-c]):not(#cols *){--tx:#000;--gold:#000;background:#f0cd62;border-color:#f0cd62;color:#000;box-shadow:none}html.hc:not(#x) .pb.on:not([data-c]):not(#cols *) b{color:#000}html.hc:not(#x) :is(#cols .on,.nb.on,.pb.on[data-c],#lo.on){background:#3a3000;border-color:#f0cd62;box-shadow:inset 0 0 0 2px #f0cd62}";
// The plain color under the metal is needed: iOS paints the status bar with the background color of the page, without one it turns white
// Titan: brushed metal around the board, the board itself stays plain so its grid is easy to see (Jo). Keys that can be used are raised, used ones lie flat
function metal(l){const br=l?"repeating-linear-gradient(90deg,rgba(255,255,255,.28) 0 1px,rgba(90,100,115,.05) 1px 2px,transparent 2px 4px)":"repeating-linear-gradient(90deg,rgba(255,255,255,.022) 0 1px,rgba(0,0,0,.05) 1px 2px,transparent 2px 4px)",
  bg=l?"linear-gradient(155deg,#f4f6f8 0%,#d3d8de 24%,#eef1f4 46%,#c9cfd6 72%,#e6eaee 100%)":"linear-gradient(155deg,#3d434b 0%,#23272d 24%,#363c44 46%,#1d2126 72%,#30363d 100%)",
  tile=l?"linear-gradient(165deg,#fff 0%,#e9edf1 48%,#fbfcfd 52%,#dde2e8 100%)":"linear-gradient(165deg,#525a64 0%,#383f47 46%,#424a53 54%,#2b3037 100%)",
  edge=l?"inset 0 1px 0 #fff,inset 0 -1px 0 rgba(60,70,85,.22),0 2px 5px rgba(30,40,55,.18)":"inset 0 1px 0 rgba(255,255,255,.26),inset 0 -1px 0 rgba(0,0,0,.4),0 3px 8px rgba(0,0,0,.35)",
  ac=l?"linear-gradient(170deg,#6f93b8 0%,#24486e 45%,#3d6892 55%,#18375a 100%)":"linear-gradient(170deg,#dcefff 0%,#7fb0dc 46%,#a5cdf0 54%,#5c8fbd 100%)",
  key=l?"linear-gradient(180deg,#fff,#eef1f4)":"linear-gradient(180deg,#6d7884,#48515b)",H="html[data-dkt=titan][data-dkt] ",ln=l?"#b4bdc7":"#505964",off=l?"#7f8a96":"#68727d",sel=l?"#dcebf8":"#20405c",st=l?"#18375a":"#dcefff",
  used=":is(.dn,.no,.us,.gone,.u):not(.on)";
  return "html,body{background:"+br+","+bg+" fixed "+(l?"#eef1f4":"#30353c")+"!important}.r.hm,.r,#start,#app,#game{background:none!important}"+
  ".tile,.hm .gear,.gs-bar{background:"+tile+"!important;border-color:"+(l?"#b4bcc6":"#5b646f")+"!important;box-shadow:"+edge+"!important}.pic{background:"+(l?"#eef1f4":"#1b1f24")+"!important;box-shadow:inset 0 1px 3px rgba(0,0,0,"+(l?.18:.5)+")}"+
  ".gs-tile{background:"+(l?"#f4f6f8":"#23272c")+"!important;box-shadow:"+edge+"!important;--gl:"+ln+";--gr:"+ln+"}.gs-keys{background:"+br+","+(l?tile:"linear-gradient(165deg,#30363d,#1f2328)")+"!important;box-shadow:"+edge+"!important}"+
  H+".gs-keys :is(.nb,.pb),"+H+'.gs-keys .k:not([class*=" s-"]):not([style*="ackground"]){background:'+key+";box-shadow:"+edge+";border-color:transparent}"+H+".gs-keys :is(.nb,.pb):not(.on):not(:disabled),"+H+".gs-keys .pb:not(.on) :is(small,span:not([class])){color:"+(l?"#46505b":"#dde3e9")+"}"+
  H+".gs-keys .k:is(.s-a,.s-x),"+H+".gs-keys :is(.nb,.pb)"+used+"{background:"+(l?"#ccd3da":"#262b31")+";box-shadow:none;border-color:transparent;color:"+off+"}"+H+".gs-keys :is(.nb,.pb)"+used+" :is(b,small,span:not([class])){color:"+off+"}"+
  H+".gs-keys :is(.nb,.pb).on{background:"+sel+";color:"+st+";border-color:"+(l?"#3d6892":"#8fc0ea")+"}"+H+".gs-keys .pb.on b{background:none;color:"+st+"}"+H+".gs-keys .pb.on .pc:not(.an){background:"+st+"}"+H+".gs-keys .pb.on .pc.an{border-color:"+st+"}"+
  H+".gs-keys :is(.pb,.nb):disabled{background:none;box-shadow:none}"+
  ".logo i,.tile b i,.gs-wm i,.ud i{background:"+ac+";-webkit-background-clip:text;background-clip:text;color:transparent!important;padding-right:.04em}"+
  ".gs-bar .gs-hm,.grp [aria-pressed=true] i{background:"+ac+"!important;border:0!important}.grp i,.grp button i{box-shadow:none!important}.grp button:not([aria-pressed=true]) i{background:"+(l?"#e3e7ec":"#2b3037")+"!important}"}
// Words for colors: "Gold", "Violett" and "Blau" in rules, helps and on keys follow the theme [Dunkel, Hell]. Not in "Was ist neu", the tour and the pictures of Hanjie
const WD={saphir:[["Blau","Gold","Türkis"],["Blau","Gold","Türkis"]],smaragd:[["Gold","Violett","Blau"],["Grün","Violett","Blau"]],amethyst:[["Violett","Gold","Türkis"],["Violett","Gold","Türkis"]],
  petrol:[["Türkis","Gold","Blau"],["Petrol","Violett","Gold"]],espresso:[["Gold","Violett","Blau"],["Braun","Violett","Blau"]],titan:[["Blau","Gold","Türkis"],["Blau","Gold","Türkis"]]};
const WX=/(^|[^\wäöüßÄÖÜ])(gold(?:en)?|violett|blau|schwarz)(e[nrsm]?)?(?![\wäöüßÄÖÜ])/gi;
const SW=/^(schiffe|sudoku|kakuro|skyline)$/.test(PG)?"Weiß":/^(akari|bruecken|kagami|denki|kakurasu|paketto|to|tsunagi)$/.test(PG)?"Gelb":"";
function word(s){const st=now;return s.replace(WX,(m,p,w,e)=>{const i={g:0,v:1,b:2,s:3}[w[0].toLowerCase()];let o;if(st.t==="kontrast"){if(i!==3||!SW)return m;o=SW}else{if(i===3)return m;o=WD[st.t][st.lt?1:0][i];if("gvb"[i]===o[0].toLowerCase()&&o!=="Grün"&&["Gold","Violett","Blau"][i]===o)return m}
  if(e)o=({Gold:"Golden",Türkis:"Türkisfarben",Petrol:"Petrolfarben"}[o]||o)+e;return p+(w[0]===w[0].toUpperCase()?o:o.toLowerCase())})}
// The same in the other languages. WO: the words to look for, i(word): 0 gold, 1 violet, 2 blue, 3 black, to(color, word, text before it): the word for the new color.
// Spanish and French words agree with their noun, so the new word takes gender and number of the old one.
// Japanese and Korean: the new word is a noun, so an adjective ("青い枠", "파란 칸") becomes "金色の枠", "금색 칸"
const LG=get("dk-lang"),
  ES={Blau:["azul","azul","azules","azules"],Gold:["dorado","dorada","dorados","doradas"],Türkis:["turquesa","turquesa","turquesas","turquesas"],Violett:["morado","morada","morados","moradas"],Grün:["verde","verde","verdes","verdes"],Petrol:["petróleo","petróleo","petróleo","petróleo"],Braun:["marrón","marrón","marrones","marrones"],Weiß:["blanco","blanca","blancos","blancas"],Gelb:["amarillo","amarilla","amarillos","amarillas"]},
  FR={Blau:["bleu","bleue","bleus","bleues"],Gold:["doré","dorée","dorés","dorées"],Türkis:["turquoise","turquoise","turquoises","turquoises"],Violett:["violet","violette","violets","violettes"],Grün:["vert","verte","verts","vertes"],Petrol:["pétrole","pétrole","pétrole","pétrole"],Braun:["marron","marron","marron","marron"],Weiß:["blanc","blanche","blancs","blanches"],Gelb:["jaune","jaune","jaunes","jaunes"]},
  JA={Blau:"青",Gold:"金",Türkis:"水",Violett:"紫",Grün:"緑",Petrol:"青緑",Braun:"茶",Weiß:"白",Gelb:"黄"},
  KO={Blau:"파란색",Gold:"금색",Türkis:"청록색",Violett:"보라색",Grün:"초록색",Petrol:"진청록색",Braun:"갈색",Weiß:"흰색",Gelb:"노란색"},
  WO={ja:{of:/[金紫青黒]色|青[いく]|黒い|^[金黒]$/g,i:w=>"金紫青".indexOf(w[0]),to:(o,w)=>JA[o]+(w[1]?"色":"")+({い:"の",く:"に"}[w[1]]||"")},
  ko:{of:/(?:금|보라|파란|검은)색|파랗게|(?:파란|검은)(?= |$)/g,i:w=>"금보파".indexOf(w[0]),to:(o,w)=>KO[o]+(w==="파랗게"?"으로":"")},
  en:{of:/\b(gold(?:en)?|purple|blue|black)\b/gi,i:w=>"gpb".indexOf(w[0]),to:o=>({Blau:"blue",Gold:"gold",Türkis:"turquoise",Violett:"purple",Grün:"green",Petrol:"teal",Braun:"brown",Weiß:"white",Gelb:"yellow"})[o]},
  // "azul" does not show the gender: "línea azul" becomes "línea de color dorado"
  es:{of:/\b(dorad[oa]s?|morad[oa]s?|azul(?:es)?|negr[oa]s?)\b/gi,i:w=>"dma".indexOf(w[0]),to:(o,w,v)=>w[0]==="a"&&ES[o][0]!==ES[o][1]?(/(^|\b(en|color)\s|[^\wáéíóúñ,\s]\s*)$/i.test(v)?"":"de color ")+ES[o][0]:ES[o][(/as?$/.test(w)?1:0)+(/s$/.test(w)?2:0)]},
  fr:{of:/\b(doré|violet(?=te|s|\b)|bleu|noir)((?:te)?e?s?)(?![\wà-ÿ])/gi,i:w=>"dvb".indexOf(w[0]),to:(o,w)=>FR[o][(/(ée|te|ue|re)s?$/.test(w)?1:0)+(/s$/.test(w)?2:0)]}}[LG];
const WB={en:/^black$/,es:/^negr/,fr:/^noir/,ja:/^黒/,ko:/^검/}[LG];
function wordOf(s){const st=now;return s.replace(WO.of,(m,...a)=>{const w=m.toLowerCase(),i=WO.i(w),k=WB.test(w),at=a.find(x=>typeof x==="number");let o;
  if(st.t==="kontrast"){if(!k||!SW)return m;o=SW}else{if(k)return m;o=WD[st.t][st.lt?1:0][i];if(o===["Gold","Violett","Blau"][i])return m}
  o=WO.to(o,w,s.slice(0,at));return m[0]===m[0].toUpperCase()?o[0].toUpperCase()+o.slice(1):o})}
const WQ=WO?new RegExp(WO.of.source,"i"):/gold|violett|blau|schwarz/i;
// What scripts write: colors in attributes and words in texts. AT, TX remember the original, for a change of the theme
const NA=["fill","stroke","stop-color","style","content"],SEL='[fill^="#"],[stroke^="#"],[stop-color^="#"],[style*="#"],[style*="rgb"]',OFF="svg.fl,[data-fix]",NOW="#wn,#wnv,#ab,[data-fix],script,style";let AT=new WeakMap(),TX=new WeakMap(),now={t:"anthrazit",lt:false},mo=null,own=null;const ST=[];
function col(e,h,rec){h=h.toLowerCase();if(rec.has(h)||OUT.has(h)&&!SRC.has(h))return h;const o=one(T[now.t],now.lt,h);if(o!==h)rec.set(o,h);return o}
function attr(e,a){const v=e.getAttribute(a);if(!v)return;if(a==="content"){if(e.name!=="theme-color")return;if(now.t==="kontrast"){if(v!=="#000000"){let r=AT.get(e);if(!r)AT.set(e,r=new Map());r.set("#000000",v);e.setAttribute(a,"#000000")}return}}else if(now.t==="kontrast"||e===D.body||e.closest(OFF))return;
  if(!/#|rgb/.test(v))return;let r=AT.get(e);const r0=r||new Map(),n=v.replace(CX,(m,n,h,x,f,R,G,B)=>{const q=h||x||hex([+R,+G,+B]),o=col(e,q,r0);return o===q.toLowerCase()?m:n?n+":"+o:x?o:f+num(o)});
  if(n!==v){if(!r)AT.set(e,r0);e.setAttribute(a,n)}}
function text(n){if(n.nodeType!==3){if(!WQ.test(n.textContent))return;const w=D.createTreeWalker(n,4),L=[];while(w.nextNode())L.push(w.currentNode);L.forEach(text);return}
  const v=n.data,r=TX.get(n);if(r&&r[1]===v||!WQ.test(v)||PG==="hanjie"||!n.parentElement||n.parentElement.closest(NOW))return;const o=WO?wordOf(v):word(v);if(o!==v){TX.set(n,[v,o]);n.data=o}}
function scan(n){if(n.nodeType===1){if(n.matches(SEL))NA.forEach(a=>attr(n,a));if(now.t!=="kontrast")n.querySelectorAll(SEL).forEach(e=>NA.forEach(a=>attr(e,a)))}if(n.nodeType===1||n.nodeType===3)text(n)}
function watch(){const m=D.querySelector('meta[name="theme-color"]');if(m)attr(m,"content");scan(R);if(!mo){mo=new MutationObserver(L=>{for(const x of L){if(x.type==="attributes")attr(x.target,x.attributeName);else if(x.type==="characterData")text(x.target);else x.addedNodes.forEach(scan)}mo.takeRecords()});
  mo.observe(R,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:NA})}}
// Everything back to the original colors and words
function back(){if(mo){mo.disconnect();mo=null}D.querySelectorAll("*").forEach(e=>{const r=AT.get(e);if(r)NA.forEach(a=>{const v=e.getAttribute(a);if(v)e.setAttribute(a,v.replace(CX,(m,n,h,x,f,R,G,B)=>{const q=(h||x||hex([+R,+G,+B])).toLowerCase(),o=r.get(q);return!o?m:n?n+":"+o:x?o:f+num(o)}))})});
  const w=D.createTreeWalker(R,4);while(w.nextNode()){const r=TX.get(w.currentNode);if(r&&r[1]===w.currentNode.data)w.currentNode.data=r[0]}AT=new WeakMap();TX=new WeakMap()}
function state(){const th=get("dk-th"),t=get("dk-thm");return th==="contrast"?{t:"kontrast",lt:get("dk-hcd")!=="1"}:{t:T[t]||t==="anthrazit"?t:LIST[0],lt:th==="light"}}
function apply(){const old=now;now=state();const on=T[now.t]||now.t==="kontrast"&&!now.lt;if(old.on)back();now.on=!!on;R.dataset.dkt=now.t;M=new Map();SRC=new Set();OUT=new Set();
  if(!ST.length)D.querySelectorAll("style").forEach(e=>ST.push([e,e.textContent]));
  if(on||old.on)for(const[e,s]of ST)e.textContent=!on?s:now.t==="kontrast"?hcd(s):sheet(s,T[now.t],now.lt);
  const x=(!on?"":(now.t==="kontrast"?HCX:now.t==="titan"?metal(now.lt):"")+medals(now.t,now.lt))+ending(now.t,now.lt);if(own){own.remove();own=null}if(x){own=D.createElement("style");own.textContent=x;D.head.append(own)}
  const b=D.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');if(b&&now.t==="kontrast"&&!now.lt)b.content="black-translucent";if(on)watch()}
// Once for everyone, on whichever page is opened first after the update: Titan in Dunkel (Jo, 2026-12-30), whatever was set before. From then on only the player changes it.
// dk-th stays missing for a new player, the start page tells by it who has played before. The script at the top of a game may already have set Hell or Kontrast: back to Dunkel
if(get("dk-tn")!=="1"){put("dk-tn","1");put("dk-thm",LIST[0]);if(get("dk-th")!==null)put("dk-th","dark");
  if(get("dk-tn")==="1"&&(R.classList.contains("lt")||R.classList.contains("hc"))){R.classList.remove("lt","hc");const m=D.querySelector('meta[name="theme-color"]'),b=D.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');if(m)m.content="#1b1c1e";if(b)b.content="black-translucent"}}
apply();
// A page from the back-forward cache may be older than the setting
const key=()=>JSON.stringify([get("dk-th"),get("dk-thm"),get("dk-hcd")]),k0=key();addEventListener("pageshow",e=>{if(e.persisted&&key()!==k0&&!D.getElementById("prefs"))location.reload()});
return{LIST,state,apply,
  // Stores a theme and its mode; dk-th keeps the values that every page knows
  set(t,lt){if(t==="kontrast"){put("dk-th","contrast");put("dk-hcd",lt?"0":"1")}else{put("dk-thm",t);put("dk-th",lt?"light":"dark")}},
  // Some colors of Anthrazit as they look in another theme, for the small pictures in the settings
  pal:(t,lt,L)=>T[t]?L.map(h=>{const o=map(T[t],lt,num(h));return o?hex(o):h}):L}})();
// ---- End of the themes ----
</script>
