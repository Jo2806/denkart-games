// ---- Pictures ----
// Loaded from bilder/ when a puzzle needs them, all tiles point to the one picture. Five small ones are inside the page: for the examples, and in place of a picture that can't be loaded.
// Where they come from: src/motive/LIESMICH.md
const KL=/*__KLEIN__*/{},ART={classic:["pfau","stadt","schiff","eule","kraniche","falter","lok","oase","koi","lotus","brunnen","flug"],
  kunst:["mona","nacht","perle","kuss","schrei","wache","wanderer","jatte","meninas","babel","hase","galette","kandinsky","gothic","milch","jaeger","seerosen","pferde","terrasse","bar","temeraire","welle","tanz","karten","sonnen","adele","senecio","macke"],
  land:["see","duenen","canyon","polar","inseln","vulkan","herbst","toskana","eis","kueste","mond","lavendel"]};
// The most columns with which no two tiles of a picture look alike (measured, motive/gleich.py); not in the list: every size
const PMAX={canyon:5,duenen:5,eis:5,gothic:6,hase:3,herbst:4,inseln:5,kueste:6,lavendel:6,mona:6,perle:6,see:6,tanz:6,toskana:6,vulkan:6};
const PICK=Object.values(ART).flat(),hasPic=m=>!!ART[m]||m==="roll"||m==="gross",artOf=k=>Object.keys(ART).find(a=>ART[a].includes(k));
const ca=y=>$t("um {n}",{n:y});
// Paintings: painter, title, year
const KUNST={mona:[$t("Leonardo da Vinci"),$t("Mona Lisa"),ca("1503–1506")],nacht:[$t("Vincent van Gogh"),$t("Sternennacht"),"1889"],perle:[$t("Jan Vermeer"),$t("Das Mädchen mit dem Perlenohrring"),ca("1665")],
  kuss:[$t("Gustav Klimt"),$t("Der Kuss"),"1907–1908"],schrei:[$t("Edvard Munch"),$t("Der Schrei"),"1893"],wache:[$t("Rembrandt"),$t("Die Nachtwache"),"1642"],
  wanderer:[$t("Caspar David Friedrich"),$t("Der Wanderer über dem Nebelmeer"),ca("1817")],jatte:[$t("Georges Seurat"),$t("Ein Sonntagnachmittag auf der Insel La Grande Jatte"),"1884–1886"],
  meninas:[$t("Diego Velázquez"),$t("Las Meninas"),"1656"],babel:[$t("Pieter Bruegel der Ältere"),$t("Der Turmbau zu Babel"),"1563"],hase:[$t("Albrecht Dürer"),$t("Feldhase"),"1502"],
  galette:[$t("Pierre-Auguste Renoir"),$t("Bal du moulin de la Galette"),"1876"],kandinsky:[$t("Wassily Kandinsky"),$t("Komposition VIII"),"1923"],gothic:[$t("Grant Wood"),$t("American Gothic"),"1930"],
  milch:[$t("Jan Vermeer"),$t("Dienstmagd mit Milchkrug"),ca("1660")],jaeger:[$t("Pieter Bruegel der Ältere"),$t("Die Jäger im Schnee"),"1565"],seerosen:[$t("Claude Monet"),$t("Seerosen"),"1906"],
  pferde:[$t("Franz Marc"),$t("Die großen blauen Pferde"),"1911"],terrasse:[$t("Vincent van Gogh"),$t("Caféterrasse am Abend"),"1888"],bar:[$t("Édouard Manet"),$t("Bar in den Folies-Bergère"),"1882"],
  temeraire:[$t("William Turner"),$t("Die letzte Fahrt der Temeraire"),"1839"],welle:[$t("Katsushika Hokusai"),$t("Die große Welle vor Kanagawa"),ca("1831")],tanz:[$t("Edgar Degas"),$t("Die Tanzklasse"),"1874"],karten:[$t("Paul Cézanne"),$t("Die Kartenspieler"),"1890–1892"],
  sonnen:[$t("Vincent van Gogh"),$t("Sonnenblumen"),"1888"],adele:[$t("Gustav Klimt"),$t("Adele Bloch-Bauer I"),"1907"],senecio:[$t("Paul Klee"),$t("Senecio"),"1922"],macke:[$t("August Macke"),$t("Dame in grüner Jacke"),"1913"]};
const PICN={pfau:$t("Pfau"),stadt:$t("Stadt bei Nacht"),schiff:$t("Ozeandampfer"),eule:$t("Eule"),kraniche:$t("Zwei Kraniche"),falter:$t("Schmetterling"),lok:$t("Dampflok"),oase:$t("Oase"),koi:$t("Zwei Kois"),lotus:$t("Lotusblüte"),brunnen:$t("Springbrunnen"),flug:$t("Flug über die Stadt"),
  see:$t("Bergsee"),duenen:$t("Karawane in den Dünen"),canyon:$t("Canyon"),polar:$t("Nordlicht"),inseln:$t("Inseln im Meer"),vulkan:$t("Vulkan"),herbst:$t("Herbst am Fluss"),toskana:$t("Hügel in der Toskana"),eis:$t("Pinguine im Eis"),kueste:$t("Steilküste mit Leuchtturm"),mond:$t("Mondnacht am See"),lavendel:$t("Lavendelfeld")};
const picNm=k=>KUNST[k]?$t("{n}: {t}, {j}",{n:KUNST[k][0],t:KUNST[k][1],j:KUNST[k][2]}):$t("Motiv: {n}",{n:PICN[k]});
// A changed picture gets a new file name, because devices keep the old file
const PNEU={schrei:2,seerosen:2,temeraire:2,karten:2},PU=k=>"bilder/"+k+(PNEU[k]?"-"+PNEU[k]:"")+".webp",PD=(()=>{const d=document.createElement("div");d.style.cssText="position:absolute;width:0;height:0;overflow:hidden";d.setAttribute("aria-hidden","true");d.innerHTML='<svg width="0" height="0"><defs>'+Object.keys(KL).map(k=>'<image id="pc-_'+k+'" width="100" height="100" href="'+KL[k]+'"/>').join("")+"</defs></svg>";document.body.prepend(d);return d.querySelector("defs")})();
// Puts a picture into the page; the promise ends when it is there, at the latest after 5 s. If it can't be loaded (second try after 0.8 s), it gives the one to take in its place.
// Safari does not show a picture that comes after the board was drawn (Jo, 2027-01-01: picture gone after the update), so the board is then drawn again
const picIn={},picGet=k=>!k||k[0]==="_"?Promise.resolve():picIn[k]=picIn[k]||new Promise(ok=>{const i=new Image();let e=document.getElementById("pc-"+k),n=0;
  if(!e){e=document.createElementNS("http://www.w3.org/2000/svg","image");e.id="pc-"+k;e.setAttribute("width",100);e.setAttribute("height",100);PD.append(e)}
  const da=h=>{e.setAttribute("href",h);if(P&&P.pic===k&&!won&&!$("app").hidden)render()};
  i.onload=()=>{da(i.src);ok()};i.onerror=()=>{if(!n++){setTimeout(()=>{i.src=PU(k)+"?2"},800);return}
    const r={classic:"pfau",kunst:"nacht",land:"see"}[artOf(k)];delete picIn[k];da(KL[r]);if(r===k)ok();else picGet(r).then(()=>ok(r))};setTimeout(ok,5000);i.src=PU(k)});
