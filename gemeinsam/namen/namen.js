// ---- Names of the games (Jo, 2026-12-25): from gemeinsam/namen/, put in by einbauen.py. Do not change it here ----
// dk-nam (setting on the start page): "ja" = Japanese names, anything else = the names in the language of the app (default, Jo). Each game: Japanese, German, English. The part after | is gold.
// The tour and the film are always German; folders, storage keys and old entries of "Was ist neu" keep their names
const DKN=(()=>{const CUR="CUR_",L={
  sudoku:["Su|doku","Su|doku","Su|doku"],kakuro:["Kaku|ro","Sum|men","Kaku|ro"],
  bruecken:["Ha|shi","Brü|cken","Brid|ges"],slitherlink:["Slither|link","Rund|weg","Fen|ces"],
  wordle:["Word|le","Word|le","Word |Guess"],kazu:["Ka|zu","Ziel|zahl","Tar|get"],
  schiffe:["Bima|ru","Schif|fe","Fle|et"],hanjie:["Han|jie","Nono|gramm","Nono|gram"],
  tsunagi:["Tsu|nagi","Netz|werk","Net|work"],denki:["Den|ki","Schalt|kreis","Cir|cuit"],
  michi:["Mi|chi","Zahlen|weg","Number |Path"],skyline:["Sky|line","Sky|line","Sky|scrapers"],
  akari:["Aka|ri","Lam|pen","Light |Up"],senro:["Sen|ro","Glei|se","Tra|cks"],
  kagami:["Kaga|mi","Spie|gel","Mir|rors"],meirei:["Mei|rei","Robo|ter","Ro|bot"],
  tentai:["Ten|tai","Gala|xien","Gala|xies"],gattai:["Gat|tai","Ver|schmelzen","Mer|ge"],
  kakurasu:["Kaku|rasu","Ge|wichte","Wei|ghts"],to:["T|ō","Zehner|paare","Ten |Pairs"],
  paketto:["Pa|ketto","Daten|pakete","Pack|ets"],bitto:["Bit|to","Bit|muster","Bit |Pattern"]
};
const de=()=>{try{return localStorage.getItem("dk-nam")!=="ja"}catch(e){return true}},
  at=()=>de()?TXT.lang==="en"?2:1:0,
  pl=s=>s.replace("|",""),
  n=id=>pl(L[id][at()]),                                                    // plain
  w=id=>{const p=L[id][at()].split("|");return p[0]+"<i>"+p[1]+"</i>"},      // wordmark
  all=(q,f)=>document.querySelectorAll(q).forEach(f);
// The other name, for the end of the help
const also=()=>{const j=pl(L[CUR][0]),d=pl(L[CUR][TXT.lang==="en"?2:1]);return j===d?"":'<p style="margin-top:16px">'+(de()?$t("Der japanische Name dieses Spiels ist „{name}“. Welche Namen du siehst, wählst du in den Einstellungen der Startseite.",{name:j}):$t("Auf Deutsch heißt dieses Spiel „{name}“. Welche Namen du siehst, wählst du in den Einstellungen der Startseite.",{name:d}))+"</p>"};
function put(){
  if(CUR){document.title=n(CUR);all("#start h1",e=>{e.setAttribute("aria-label",n(CUR));e.querySelector(".l1").innerHTML=w(CUR)});all(".gs-wm",e=>{e.innerHTML=w(CUR)})}
  all(".tile[data-g]",t=>{const g=t.dataset.g;if(!L[g])return;t.querySelector("b").innerHTML=w(g);t.querySelector("button").setAttribute("aria-label",$t("{name} auswählen",{name:n(g)}))});
  all("#dkbd a[data-g]",a=>{if(L[a.dataset.g])a.querySelector("b").innerHTML=w(a.dataset.g)});
  // The words on the pictures of Wordle and Denki
  if(TXT.lang!=="de"){const q=$t("KATZENUDELINSEL##Kachel");all('.tile[data-g="wordle"] .pic text,#dkbd a[data-g="wordle"] text',(e,i)=>{e.textContent=q[i%15]});all('.tile[data-g="denki"] .pic text,#dkbd a[data-g="denki"] text',e=>{e.textContent=$t("UND##Kachel")})}
  all("[data-nm]",e=>{e.textContent=n(e.dataset.nm)})}
put();
// Back from the settings the page may come out of the browser's memory with the old names
addEventListener("pageshow",e=>{if(e.persisted){put();dispatchEvent(new Event("resize"))}});
return{ids:L,n,w,de,also,put}})();
// ---- End of the names ----
