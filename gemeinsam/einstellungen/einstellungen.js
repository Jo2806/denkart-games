// ---- Settings of a game (Jo, 2026-12-29): from gemeinsam/einstellungen/, put in by einbauen.py. Do not change it here ----
// SET.open(box, groups) fills the window: head, the groups of the game, then "Alle Spiele", which leads to the settings of the start page. Called again while
// it is open (after a tap) it only moves the switches, so nothing jumps. A group is SET.group(heading, rows), a row SET.sw() (switch), SET.seg() (choice) or SET.end() (red key).
// The game reacts to the taps itself, by the attributes it gives a row. The start page uses only the names (THN) and pictures (pview) of the themes
const SET=(()=>{
const THN={anthrazit:$t('Anthrazit'),titan:$t('Titan'),saphir:$t('Saphir'),smaragd:$t('Smaragd'),amethyst:$t('Amethyst'),petrol:$t('Petrol'),espresso:$t('Espresso'),kontrast:$t('Kontrast')};
// Page, board, given cell, digit, own digit, selected cell, line, button
const PCOL=[['#111214','#1b1c1e','#2d2e31','#ece8df','#c9b17a','#355270','#45464b','#c9b17a'],['#dadbe0','#f0f0f2','#ffffff','#1b1c1e','#8a6414','#a9c9ed','#cfd0d6','#d6b565']],
  PKON=[['#000000','#000000','#000000','#ffffff','#f0cd62','#1f5fbf','#ffffff','#f0cd62'],['#d6d6d6','#ffffff','#ffffff','#000000','#000000','#1f5fbf','#000000','#ffd60a']];
function pview(t,lt,wide){
  const k=t==='kontrast',m=t==='titan',[pg,bd,tl,tx,ac,sm,ln,bt]=k?PKON[+lt]:DKF.pal(t,lt,PCOL[+lt]),id='pm'+(wide?'w':'')+(lt?'l':'d'),x0=wide?15:14,y0=wide?5:24,z=wide?18:18.7;
  let o='<svg class="thv" data-fix viewBox="0 0 84 '+(wide?64:96)+'" aria-hidden="true">';
  if(m)o+='<defs><linearGradient id="'+id+'" x1="0" y1="0" x2="1" y2="1">'+(lt?[['0','#fff'],['.3','#c6cdd5'],['.55','#f1f4f6'],['1','#c3cad2']]:[['0','#59626d'],['.3','#272c33'],['.55','#48515b'],['1','#1f2328']]).map(a=>'<stop offset="'+a[0]+'" stop-color="'+a[1]+'"/>').join('')+'</linearGradient></defs>';
  o+='<rect width="84" height="96" fill="'+(m?'url(#'+id+')':pg)+'"/>';
  if(!wide)o+='<text x="14" y="17" font-weight="700" font-size="11" letter-spacing="-.4" fill="'+tx+'">L<tspan dx="6.4">gi</tspan><tspan fill="'+ac+'">topia</tspan></text><path transform="translate(19.8 17) scale(.011)" fill-rule="evenodd" fill="'+tx+'" d="M37-268a272 280 0 1 0 544 0a272 280 0 1 0-544 0zM361 -268L441 -189A37 37 0 0 1 388 -136L309 -216L230 -136A37 37 0 0 1 177 -189L257 -268L177 -347A37 37 0 0 1 230 -400L309 -320L388 -400A37 37 0 0 1 441 -347z"/><rect x="14" y="85" width="56" height="5" rx="2.5" fill="'+bt+'"/>';
  o+='<rect x="'+(x0-1.5)+'" y="'+(y0-1.5)+'" width="'+(3*z+3)+'" height="'+(3*z+3)+'" rx="4" fill="'+bd+'"/>';
  [5,3,0,0,7,2,7,0,8].forEach((v,i)=>{const x=x0+i%3*z,y=y0+(i/3|0)*z,given=i%4===0&&i!==4,sel=v===7;
    o+='<rect x="'+x+'" y="'+y+'" width="'+z+'" height="'+z+'" fill="'+(sel?sm:given&&!k?tl:bd)+'" stroke="'+ln+'" stroke-width=".8"/>'+(v?'<text x="'+(x+z/2)+'" y="'+(y+z/2+4)+'" text-anchor="middle" font-weight="650" font-size="11.5" fill="'+(k&&sel?'#fff':given?tx:ac)+'">'+v+'</text>':'')});
  return o+'</svg>'}
const ch='<svg class="se-c" viewBox="0 0 9 15" width="9" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 1.5l6 6-6 6"/></svg>';
const tx=(t,s)=>"<span>"+t+(s?"<small>"+s+"</small>":"")+"</span>";
const group=(h,rows)=>"<h3>"+h+'</h3><div class="se-g">'+rows+"</div>",
  sw=(at,on,t,s)=>'<button class="se-r" '+at+' role="switch" aria-checked="'+!!on+'">'+tx(t,s)+'<i class="se-k"></i></button>',
  seg=(t,L)=>'<div class="se-r">'+tx(t)+'<div class="se-sg" role="group" aria-label="'+t+'">'+L.map(([at,l,on])=>"<button "+at+' aria-pressed="'+!!on+'">'+l+"</button>").join("")+"</div></div>",
  end=(at,t)=>'<button class="se-r end" '+at+">"+tx(t)+"</button>";
function open(box,own){
  const {t,lt}=DKF.state(),h='<div class="hh"><h2>'+$t("Einstellungen")+'</h2><button class="hx" aria-label="'+$t("Schließen")+'">✕</button></div><div class="se-s">'+(own||"")
    +group($t("Alle Spiele"),'<a class="se-r" id="setd" href="../#einstellungen-/*__SPIEL__*/">'+pview(t,lt,true)+tx($t("Darstellung, Sprache und Uhr"),THN[t]+" · "+(lt?$t("Hell"):$t("Dunkel")))+ch+"</a>")
    +"<p>"+$t("Darstellung, Sprache, Uhr und Zoom gelten für alle Spiele. Tippe im Spiel oben rechts auf die Uhr oder das Pause-Symbol, um eine Pause zu machen oder das Spiel abzubrechen.")+"</p></div>";
  const n=document.createElement("div"),q=e=>[...e.querySelectorAll("[aria-checked],[aria-pressed]")];n.innerHTML=h;const a=q(box),b=q(n);
  if(box.classList.contains("se-w")&&box.offsetParent&&a.length===b.length&&a.length){a.forEach((e,i)=>["aria-checked","aria-pressed"].forEach(k=>b[i].hasAttribute(k)&&e.setAttribute(k,b[i].getAttribute(k))));return}
  box.className="hbox se-w";box.replaceChildren(...n.childNodes)}
return{open,group,sw,seg,end,THN,pview}})();
// ---- End of the settings of a game ----
