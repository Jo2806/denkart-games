// ---- Names of the games (Jo, 2026-12-25): from gemeinsam/namen/, put in by einbauen.py. Do not change it here ----
// dk-nam (setting on the start page): "ja" = Japanese names, anything else = the names in the language of the app (default, Jo). Each game: Japanese, then one name for each language in LI. The part after | is gold.
// The tour and the film are always German; folders, storage keys and old entries of "Was ist neu" keep their names
const DKN=(()=>{const CUR="CUR_",L={
  sudoku:["Su|doku","Su|doku","Su|doku","Su|doku","Su|doku","ナン|プレ","스도|쿠"],kakuro:["Kaku|ro","Sum|men","Kaku|ro","Kaku|ro","Kaku|ro","クロス|サム","카쿠|로"],
  bruecken:["Ha|shi","Brü|cken","Brid|ges","Puen|tes","Pon|ts","橋|かけ","다리 |놓기"],slitherlink:["Slither|link","Rund|weg","Fen|ces","Va|llas","Clô|tures","フェ|ンス","울타|리"],
  keiro:["Kei|ro","Rechen|weg","Number |Trail","Ruta |de cálculo","Fil |de calcul","計算|の道","계산 |길"],
  shiki:["Shi|ki","Kal|kule","Math |Guess","Cuenta |oculta","Calcul |caché","数式|当て","등식 |맞히기"],
  wordle:["Word|le","Word|le","Word |Guess","Palabra |oculta","Mot |caché","ことば|当て","단어 |맞히기"],kazu:["Ka|zu","Ziel|zahl","Tar|get","Obje|tivo","Ci|ble","ター|ゲット","목표 |숫자"],
  schiffe:["Bima|ru","Schif|fe","Fle|et","Flo|ta","Flot|te","船|さがし","함|대"],hanjie:["Han|jie","Nono|gramm","Nono|gram","Nono|grama","Nono|gramme","ノノ|グラム","노노|그램"],
  tsunagi:["Tsu|nagi","Netz|werk","Net|work","Re|des","Ré|seau","ネット|ワーク","네트|워크"],denki:["Den|ki","Schalt|kreis","Cir|cuit","Cir|cuito","Cir|cuit","回|路","회|로"],
  michi:["Mi|chi","Zahlen|weg","Number |Path","Camino |numérico","Chemin |numéroté","数字|の道","숫자 |길"],skyline:["Sky|line","Sky|line","Sky|scrapers","Rasca|cielos","Gratte|-ciel","摩天|楼","고층 |빌딩"],
  akari:["Aka|ri","Lam|pen","Light |Up","Lám|paras","Lam|pes","ラン|プ","램|프"],senro:["Sen|ro","Glei|se","Tra|cks","Ví|as","Ra|ils","線|路","기찻|길"],
  kagami:["Kaga|mi","Spie|gel","Mir|rors","Espe|jos","Mi|roirs","鏡|と光","거|울"],meirei:["Mei|rei","Robo|ter","Ro|bot","Ro|bot","Ro|bot","ロ|ボット","로|봇"],
  tentai:["Ten|tai","Gala|xien","Gala|xies","Gala|xias","Gala|xies","銀|河","은|하"],gattai:["Gat|tai","Ver|schmelzen","Mer|ge","Fu|sión","Fu|sion","合|体","합치|기"],
  kakurasu:["Kaku|rasu","Ge|wichte","Wei|ghts","Pe|sas","Po|ids","おも|り","무게|추"],to:["T|ō","Zehner|paare","Ten |Pairs","Parejas |de diez","Paires |de dix","10の|ペア","10 |만들기"],
  paketto:["Pa|ketto","Daten|pakete","Pack|ets","Paque|tes","Pa|quets","パ|ケット","패|킷"],bitto:["Bit|to","Bit|muster","Bit |Pattern","Patrón |de bits","Motif |de bits","ビット|模様","비트 |패턴"],
  suiso:["Sui|sō","Wasser|stand","Water |Level","Nivel |de agua","Niveau |d’eau","水|槽","수|조"],kaiten:["Kai|ten","Dreh|summen","Spin |Sums","Gira |y suma","Tourne |et somme","回転|たし算","회전 |덧셈"],
  karamari:["Kara|mari","Kabel|salat","Un|tangle","Enre|dos","Méli|-mélo","から|まり","엉킨 |선"],takuzu:["Taku|zu","Bi|när","Bi|nary","Bi|nario","Bi|naire","バイ|ナリ","이|진수"],
  boheki:["Bō|heki","Viren|schutz","Fire|wall","Anti|virus","Anti|virus","ウイルス|対策","바이러스 |차단"],kanjo:["Kan|jō","Daten|ring","Data |Ring","Anillo |de datos","Anneau |de données","データ|リング","데이터 |링"],
  naname:["Nana|me","Schräg|lage","Slan|ted","Diago|nales","Diago|nales","なな|め","빗|금"],fusen:["Fū|sen","Auf|trieb","Up|draft","Glo|bos","Bal|lons","風|船","풍|선"],
  damu:["Da|mu","Stau|see","Reser|voir","Em|balse","Réser|voir","貯水|池","저수|지"],
  jishaku:["Ji|shaku","Mag|nete","Mag|nets","Ima|nes","Ai|mants","磁|石","자|석"],
  kuruma:["Kuru|ma","Aus|parken","Un|park","Desa|parcar","Sortie |libre","出庫|パズル","차 |빼기"],
  zurasu:["Zu|rasu","Schieb|ung","Slid|ing","Desli|zar","Glis|ser","スライ|ド","밀어|맞추기"],
  suido:["Sui|dō","Wasser|werk","Water|works","Red |de agua","Château |d’eau","水道|パズル","수도|국"],
  mizu:["Mi|zu","Um|füllen","Pour|ing","Tras|vase","Trans|vaser","水|うつし","물|붓기"]
};
const LI=["de","en","es","fr","ja","ko"].indexOf(TXT.lang)+1||1;
// An app in Japanese has only its own names, there is no second choice
const de=()=>{if(TXT.lang==="ja")return true;try{return localStorage.getItem("dk-nam")!=="ja"}catch(e){return true}},
  at=()=>de()?LI:0,
  pl=s=>s.replace("|",""),
  n=id=>pl(L[id][at()]),                                                    // plain
  w=id=>{const p=L[id][at()].split("|");return p[0]+"<i>"+p[1]+"</i>"},      // wordmark
  all=(q,f)=>document.querySelectorAll(q).forEach(f);
// The other name, for the end of the help
const also=()=>{const j=pl(L[CUR][0]),d=pl(L[CUR][LI]);return j===d||TXT.lang==="ja"?"":'<p style="margin-top:16px">'+(de()?$t("Der japanische Name dieses Spiels ist „{name}“. Welche Namen du siehst, wählst du in den Einstellungen der Startseite.",{name:j}):$t("Auf Deutsch heißt dieses Spiel „{name}“. Welche Namen du siehst, wählst du in den Einstellungen der Startseite.",{name:d}))+"</p>"};
// Smaller where the name is too long: next to the progress in the game, and one wide word on the start screen
const sm=k=>'<span style="font-size:'+k.toFixed(2)+'em">'+w(CUR)+"</span>";
// The words on the pictures of Wordle and Denki. The band calls it too, once its tiles are there
function pics(){if(TXT.lang!=="de"){const q=$t("KATZENUDELINSEL##Kachel");all('.tile[data-g="wordle"] .pic text,#dkbd a[data-g="wordle"] text',(e,i)=>{e.textContent=q[i%15]});all('.tile[data-g="denki"] .pic text,#dkbd a[data-g="denki"] text',e=>{e.textContent=$t("UND##Kachel")})}}
function put(){
  if(CUR){document.title=n(CUR);all("#start h1",e=>{e.setAttribute("aria-label",n(CUR));e.querySelector(".l1").innerHTML=CUR==="hanjie"&&at()===4?sm(.88):w(CUR)});all(".gs-wm",e=>{const k=n(CUR).length;e.innerHTML=k>12?sm(11.5/k):w(CUR)})}
  all(".tile[data-g]",t=>{const g=t.dataset.g;if(!L[g])return;t.querySelector("b").innerHTML=w(g);t.querySelector("button").setAttribute("aria-label",$t("{name} auswählen",{name:n(g)}))});
  all("#dkbd a[data-g]",a=>{if(L[a.dataset.g])a.querySelector("b").innerHTML=w(a.dataset.g)});
  pics();
  all("[data-nm]",e=>{e.textContent=n(e.dataset.nm)})}
put();
// Back from the settings the page may come out of the browser's memory with the old names
addEventListener("pageshow",e=>{if(e.persisted){put();dispatchEvent(new Event("resize"))}});
return{ids:L,n,w,de,also,put,pics}})();
// ---- End of the names ----
