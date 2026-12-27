// ---- Names of the games (Jo, 2026-12-25): from gemeinsam/namen/, put in by einbauen.py. Do not change it here ----
// dk-nam (setting on the start page): "ja" = Japanese names, anything else = German ones (default, Jo). The part after | is gold.
// The tour and the film are always German; folders, storage keys and old entries of "Was ist neu" keep their names
const DKN=(()=>{const CUR="CUR_",L={
  sudoku:["Su|doku","Su|doku"],kakuro:["Kaku|ro","Sum|men"],
  bruecken:["Ha|shi","Brü|cken"],slitherlink:["Slither|link","Rund|weg"],
  wordle:["Word|le","Word|le"],kazu:["Ka|zu","Ziel|zahl"],
  schiffe:["Bima|ru","Schif|fe"],hanjie:["Han|jie","Nono|gramm"],
  tsunagi:["Tsu|nagi","Netz|werk"],denki:["Den|ki","Schalt|kreis"],
  michi:["Mi|chi","Zahlen|weg"],skyline:["Sky|line","Sky|line"],
  akari:["Aka|ri","Lam|pen"],senro:["Sen|ro","Glei|se"],
  kagami:["Kaga|mi","Spie|gel"],meirei:["Mei|rei","Robo|ter"],
  tentai:["Ten|tai","Gala|xien"],gattai:["Gat|tai","Ver|schmelzen"],
  kakurasu:["Kaku|rasu","Ge|wichte"],to:["T|ō","Zehner|paare"],
  paketto:["Pa|ketto","Daten|pakete"],bitto:["Bit|to","Bit|muster"]
};
const de=()=>{try{return localStorage.getItem("dk-nam")!=="ja"}catch(e){return true}},
  pl=s=>s.replace("|",""),
  n=id=>pl(L[id][+de()]),                                                    // plain
  w=id=>{const p=L[id][+de()].split("|");return p[0]+"<i>"+p[1]+"</i>"},      // wordmark
  all=(q,f)=>document.querySelectorAll(q).forEach(f);
// The other name, for the end of the help
const also=()=>{const[j,d]=L[CUR].map(pl);return j===d?"":'<p style="margin-top:16px">'+(de()?$t("Der japanische Name dieses Spiels ist „{name}“. Welche Namen du siehst, wählst du in den Einstellungen der Startseite.",{name:j}):$t("Auf Deutsch heißt dieses Spiel „{name}“. Welche Namen du siehst, wählst du in den Einstellungen der Startseite.",{name:d}))+"</p>"};
function put(){
  if(CUR){document.title=n(CUR);all("#start h1",e=>{e.setAttribute("aria-label",n(CUR));e.querySelector(".l1").innerHTML=w(CUR)});all(".gs-wm",e=>{e.innerHTML=w(CUR)})}
  all(".tile[data-g]",t=>{const g=t.dataset.g;if(!L[g])return;t.querySelector("b").innerHTML=w(g);t.querySelector("button").setAttribute("aria-label",$t("{name} auswählen",{name:n(g)}))});
  all("#dkbd a[data-g]",a=>{if(L[a.dataset.g])a.querySelector("b").innerHTML=w(a.dataset.g)});
  all("[data-nm]",e=>{e.textContent=n(e.dataset.nm)})}
put();
// Back from the settings the page may come out of the browser's memory with the old names
addEventListener("pageshow",e=>{if(e.persisted){put();dispatchEvent(new Event("resize"))}});
return{ids:L,n,w,de,also,put}})();
// ---- End of the names ----
