// ---- Names of the games (Jo, 2026-12-25): from gemeinsam/namen/, put in by einbauen.py. Do not change it here ----
// dk-nam (setting on the start page): "ja" = Japanese names, anything else = the names in the language of the app (default, Jo). Each game: Japanese, then one name for each language in LI. The part after | is gold.
// The tour and the film are always German; folders, storage keys and old entries of "Was ist neu" keep their names
const DKN=(()=>{const CUR="CUR_",L={
  sudoku:["Su|doku","Su|doku","Su|doku","Su|doku","Su|doku"],kakuro:["Kaku|ro","Sum|men","Kaku|ro","Kaku|ro","Kaku|ro"],
  bruecken:["Ha|shi","Brü|cken","Brid|ges","Puen|tes","Pon|ts"],slitherlink:["Slither|link","Rund|weg","Fen|ces","Va|llas","Clô|tures"],
  wordle:["Word|le","Word|le","Word |Guess","Palabra |oculta","Mot |caché"],kazu:["Ka|zu","Ziel|zahl","Tar|get","Obje|tivo","Ci|ble"],
  schiffe:["Bima|ru","Schif|fe","Fle|et","Flo|ta","Flot|te"],hanjie:["Han|jie","Nono|gramm","Nono|gram","Nono|grama","Nono|gramme"],
  tsunagi:["Tsu|nagi","Netz|werk","Net|work","Re|des","Ré|seau"],denki:["Den|ki","Schalt|kreis","Cir|cuit","Cir|cuito","Cir|cuit"],
  michi:["Mi|chi","Zahlen|weg","Number |Path","Camino |numérico","Chemin |numéroté"],skyline:["Sky|line","Sky|line","Sky|scrapers","Rasca|cielos","Gratte|-ciel"],
  akari:["Aka|ri","Lam|pen","Light |Up","Lám|paras","Lam|pes"],senro:["Sen|ro","Glei|se","Tra|cks","Ví|as","Ra|ils"],
  kagami:["Kaga|mi","Spie|gel","Mir|rors","Espe|jos","Mi|roirs"],meirei:["Mei|rei","Robo|ter","Ro|bot","Ro|bot","Ro|bot"],
  tentai:["Ten|tai","Gala|xien","Gala|xies","Gala|xias","Gala|xies"],gattai:["Gat|tai","Ver|schmelzen","Mer|ge","Fu|sión","Fu|sion"],
  kakurasu:["Kaku|rasu","Ge|wichte","Wei|ghts","Pe|sas","Po|ids"],to:["T|ō","Zehner|paare","Ten |Pairs","Parejas |de diez","Paires |de dix"],
  paketto:["Pa|ketto","Daten|pakete","Pack|ets","Paque|tes","Pa|quets"],bitto:["Bit|to","Bit|muster","Bit |Pattern","Patrón |de bits","Motif |de bits"]
};
const LI=["de","en","es","fr"].indexOf(TXT.lang)+1||1;
const de=()=>{try{return localStorage.getItem("dk-nam")!=="ja"}catch(e){return true}},
  at=()=>de()?LI:0,
  pl=s=>s.replace("|",""),
  n=id=>pl(L[id][at()]),                                                    // plain
  w=id=>{const p=L[id][at()].split("|");return p[0]+"<i>"+p[1]+"</i>"},      // wordmark
  all=(q,f)=>document.querySelectorAll(q).forEach(f);
// The other name, for the end of the help
const also=()=>{const j=pl(L[CUR][0]),d=pl(L[CUR][LI]);return j===d?"":'<p style="margin-top:16px">'+(de()?$t("Der japanische Name dieses Spiels ist „{name}“. Welche Namen du siehst, wählst du in den Einstellungen der Startseite.",{name:j}):$t("Auf Deutsch heißt dieses Spiel „{name}“. Welche Namen du siehst, wählst du in den Einstellungen der Startseite.",{name:d}))+"</p>"};
// Smaller where the name is too long: next to the progress in the game, and one wide word on the start screen
const sm=k=>'<span style="font-size:'+k.toFixed(2)+'em">'+w(CUR)+"</span>";
function put(){
  if(CUR){document.title=n(CUR);all("#start h1",e=>{e.setAttribute("aria-label",n(CUR));e.querySelector(".l1").innerHTML=CUR==="hanjie"&&at()===4?sm(.88):w(CUR)});all(".gs-wm",e=>{const k=n(CUR).length;e.innerHTML=k>12?sm(11.5/k):w(CUR)})}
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
