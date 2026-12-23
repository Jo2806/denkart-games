# Anweisung: Spielarten sortieren, gruppieren und auswählen für <SPIEL>.html

> **Wichtig:** Mit „Spiel“ und `<SPIEL>` ist in dieser Anweisung immer das Spiel gemeint, das in **diesem Projekt** entwickelt wird (Sudoku, Brücken, Schiffe oder ein neues Spiel), nicht Wordle. Wordle dient nur als Vorlage.

> **Schon umgesetzt?** Projekte, die diese Anleitung bereits umgesetzt haben, prüfen den Abschnitt „Änderungen an dieser Anleitung“ ganz unten und ziehen neue Einträge nach.

**Problem:** Mit jeder neuen Spielart wird die Auswahlliste länger. Ungeordnet und eng gesetzt findet man sich darin nicht mehr zurecht, und irgendwann passt sie nicht mehr auf das iPhone.

**Lösung, in allen Spielen gleich:**
1. Ähnliche Spielarten stehen beieinander, von **klassisch** bis **ganz anders**.
2. Jede Gruppe liegt auf einer eigenen **Karte**, darüber steht eine kurze, ruhige Überschrift.
3. Der Dialog hat einen **festen grauen Kopf** („Spielart“ und ✕). Nur die Liste darunter scrollt.

Vorlage ist Wordle **v2026-12-23.1** (`wordle/wordle.html`: `GRP`, `mdOpen()`, `mdMore()`). Der Code unten ist vollständig, wordle.html wird dafür nicht gebraucht. Er wurde am 23.12.2026 probeweise in Kopien von Sudoku, Brücken und Schiffe eingesetzt und lief dort in allen drei Farbmodi.

## Spielarten sortieren und gruppieren

### So entsteht die Reihenfolge
1. **Zuerst gruppieren, dann sortieren.** Frage bei jeder Spielart: *Was ist hier anders als im Original?* Spielarten mit derselben Antwort gehören zusammen (strengere Regeln, mehr auf einmal, andere Hinweise, anderer Gegner).
2. **Gruppen von klassisch bis exotisch.** Oben steht, was sich fast wie das Original spielt, unten, was man erst neu verstehen muss.
3. **Innerhalb der Gruppe genauso:** erst die einfache Form, dann die Steigerung (Strenger Modus vor Ultrastrenger Modus, Zwei Wörter vor Vier Wörter).
4. **Klassisch ist immer der allererste Eintrag.** Das tägliche Rätsel steht direkt danach in derselben Gruppe.
5. **Neue Spielarten einsortieren**, nicht hinten anhängen. Passt keine Gruppe, die Einteilung neu überlegen und Jo vorschlagen.

### So groß sind die Gruppen
- **Zwei bis drei** Spielarten je Gruppe, höchstens vier. Nur „Original“ darf aus einer einzigen bestehen.
- **Vier bis sechs** Gruppen sind überschaubar.
- **Bis fünf Spielarten insgesamt:** keine Überschriften, alle auf einer Karte. Die Reihenfolge von klassisch bis exotisch gilt trotzdem.

### So heißen die Überschriften
- Ein bis drei Wörter, leicht verständlich, keine Fachbegriffe.
- Sie sagen, **was sich ändert** („Andere Hinweise“, „Mehr und schneller“), nicht wie schwer es ist.
- Keine Überschrift wiederholt den Namen einer Spielart. Die erste Gruppe heißt überall **„Original“**, die letzte, wenn es passt, **„Ganz anders“**.

### Beispiel Wordle
| Überschrift | Spielarten | Was die Gruppe verbindet |
|---|---|---|
| Original | Klassisch, Wort des Tages | die normalen Regeln |
| Streng | Strenger Modus, Ultrastrenger Modus | gleiche Hinweise, strengere Regeln |
| Mehr und schneller | Zwei Wörter, Vier Wörter, Zeitrennen | mehrere Wörter, gleichzeitig oder gegen die Uhr |
| Andere Hinweise | Wärmer/Kälter, Nebel, Nur Zählen | die Farben zeigen etwas anderes oder verschwinden |
| Mit Tricks | Flunker, Hinterlistig | das Spiel führt dich in die Irre |
| Ganz anders | Letzte Chance, Rückwärts | ein anderes Ziel oder ein anderer Ablauf |

### Vorschläge für die anderen Spiele
Von Claude nach den Beschreibungen im Spiel zusammengestellt (Stand 23.12.2026), **von Jo noch nicht bestätigt**. Vor dem Einbau Jo zeigen.

| Spiel | Vorschlag |
|---|---|
| Sudoku (5) | ohne Überschriften: Klassisch, Diagonal, Windoku, Jigsaw, Killer |
| Brücken (9) | **Original:** Klassisch · **Neue Hindernisse:** Felsen, Fragezeichen · **Mehr erlaubt:** Drei Brücken, Kreuzungen, Diagonalen · **Ganz anders:** Ohne Kreis, Zwei Netze, Ringwelt |
| Schiffe (9) | **Original:** Klassisch, Tagesrätsel · **Andere Hinweise:** Verdeckte Zahlen, Sonar · **Neues auf dem Brett:** Riffe, Tetris-Schiffe, Ringwelt · **Gegen den Computer:** Duell, Duell 3 Schüsse |

## Verhalten des Dialogs
1. **Öffnen:** Tipp auf das Feld „Spielart“ auf der Startseite. Die Startseite selbst bleibt unverändert, der Dialog liegt nur darüber.
2. **Fester Kopf** mit „Spielart“ links und ✕ rechts, in Grautönen, nicht in Gold. Er bleibt beim Scrollen stehen.
3. **Nur die Liste scrollt.** Solange unten noch etwas kommt, läuft sie weich aus, und ein kleiner Pfeil zeigt nach unten. Am Ende verschwindet beides.
4. **Luftige Einträge:** mindestens 72 px hoch, Name 16,5 px, darunter eine kurze Zeile mit 13 px, rechts das kleine Vorschaubild. Einträge **nie enger setzen**, damit mehr auf den Bildschirm passt, dafür wird gescrollt.
5. **Karten:** leicht abgesetzte Fläche mit feinem Rahmen und runden Ecken, im Kontrastmodus weiß mit kräftigem grauem Rahmen. Die Überschrift steht **über** der Karte, 14 px halbfett in Grau, nicht antippbar.
6. **Gewählte Spielart** hell-/dunkelgold mit Goldrahmen wie bisher. Beim Öffnen ist sie immer gleich zu sehen, möglichst in der Mitte.
7. **Schließen:** Auswahl einer Spielart, ✕, Tipp neben den Dialog oder Escape. Ein Tipp auf Kopf, Überschrift oder Zwischenraum schließt **nicht**.
8. **Lage:** Passt der Dialog über das Feld, öffnet er direkt darüber. Sonst beginnt er **genau an der sicheren Oberkante `--st`**, nie höher, und reicht höchstens bis zur sicheren Unterkante (siehe „Sichere Ränder auf dem iPhone“ in `update-hinweis.md`).
9. **Bestenliste:** dieselbe Reihenfolge, ohne Überschriften.

**Schon verworfen** (Jo, 23.12.2026), bitte nicht wieder einbauen: eng gesetzte Einträge ohne Scrollen, kleine graue Überschriften in Großbuchstaben (zu schwach, die Gruppen waren nicht zu erkennen), graue Bänder über die ganze Breite (zu massiv).

## Code

### 1. Gruppen
Direkt hinter `MD`. `MDK` ergibt sich aus den Gruppen und ersetzt `MDK=Object.keys(MD)`. So folgen Dialog und Bestenliste derselben Reihenfolge. Beispiel mit den Schlüsseln von Schiffe:
```js
// Order in the list and in the high scores: similar types together, from classic to exotic. [heading, types]
const GRP=[["Original",["classic","daily"]],["Andere Hinweise",["hidden","sonar"]],["Neues auf dem Brett",["riff","tetris","ring"]],["Gegen den Computer",["duel","duel3"]]],MDK=GRP.flatMap(g=>g[1]);
```
Ohne Überschriften genügt eine Gruppe mit leerem Titel: `[["",["classic", …]]]`.

**Vorher prüfen:** `grep -n MDK <SPIEL>.html`. Nutzt eine Stelle die **Position** in `MDK`, etwa um die Spielart eines Tagesrätsels zu bestimmen, bekommt sie eine eigene feste Liste in der alten Reihenfolge. Sonst ändern sich Tagesrätsel. Die Schlüssel der Spielarten bleiben, wie sie sind, daran hängen Bestenlisten und Spielstände.

### 2. HTML
Ersetzt das bisherige `#mdl`:
```html
<div id="mdl" hidden><div class="mdb" id="mdb"><div class="mdh"><h2>Spielart</h2><button class="hx" id="mdx" aria-label="Schließen">✕</button></div><div id="mdu" role="listbox" aria-label="Spielart"></div><div class="mdm" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></div></div></div>
```

### 3. CSS
Ans Ende des `<style>`. Die bisherigen Regeln für `#mdl`, `.mdb` und `.mo` bleiben stehen und werden hier überschrieben. Eine Regel, die `.mo` auf kleinen Bildschirmen niedriger macht (`@media (max-height:…){.mo{…}}`), löschen.
```css
/* Spielart dialog: fixed grey title bar, only the list below scrolls; the lower edge fades out while there is more */
.mdb{--dl:#232427;background:var(--dl);border-radius:20px;padding:0;display:flex;flex-direction:column;overflow:hidden}html.lt .mdb,html.hc .mdb{--dl:#fff;background:var(--dl)}
.mdh{flex:none;display:flex;justify-content:space-between;align-items:center;padding:14px 14px 12px 20px;background:#34363a;border-bottom:1px solid #46484d}.mdh h2{margin:0;font-size:22px;font-weight:700}
.mdh .hx{flex:none;width:36px;height:36px;padding:0;border-radius:10px;font-size:16px;background:#44464b;border:1px solid #56585e}
html.lt .mdh{background:#e3e4e8;border-bottom-color:#cfd0d6}html.lt .mdh .hx{background:#fff;border-color:#cfd0d6}
html.hc .mdh{background:#dcdcdc;border-bottom:2px solid #000}html.hc .mdh .hx{background:#fff;border:2px solid #000}
#mdu{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:0 12px 14px}
.mdm{z-index:2;position:absolute;left:0;right:0;bottom:0;height:64px;display:flex;align-items:flex-end;justify-content:center;padding-bottom:7px;color:var(--gold);background:linear-gradient(color-mix(in srgb,var(--dl) 0%,transparent),var(--dl) 82%);pointer-events:none;opacity:0;transition:opacity .2s}.mdb.more .mdm{opacity:1}
/* Groups: a quiet heading, below it the types of the group on a card of their own */
.mgh{padding:18px 8px 9px;font-size:14px;font-weight:600;line-height:1.2;color:#b5b2aa}.mgh:empty{padding:14px 0 0}
.mgc{background:#2b2d31;border:1px solid #393b40;border-radius:16px;padding:4px}
html.lt .mgh{color:#4d5059}html.lt .mgc{background:#f5f5f7;border-color:#dcdde2}
html.hc .mgh{color:#000;font-weight:700}html.hc .mgc{background:#fff;border:2px solid #767676}
.mo{min-height:72px;padding:10px 10px 10px 14px;border-radius:13px}.mo+.mo{margin-top:2px}
.mo b{font-size:16.5px}.mo small{font-size:13px;line-height:1.35;margin-top:3px}
```

### 4. JavaScript
Ersetzt `mdOpen()` und den Klick-Handler von `#mdl`. `mdClose()`, `safeTop()` (steht in Brücken zwischen beiden, mit `let stP`) und Escape bleiben. Anzupassen sind nur die Stellen in Großbuchstaben:
- `GEWAEHLT`: die gewählte Spielart, meist `cfg.md`
- `VORSCHAU(k)`: das kleine Vorschaubild, in Sudoku `mbSvg(demoP(k),null,{small:1})`, in Brücken `mini(k)`, in Schiffe `exSVG(k)`
- `KURZTEXT(k)`: die Zeile unter dem Namen, meist `MD[k].d`, in Brücken `mdTx(k,"d")`
- `UEBERNEHMEN(k)`: was bisher beim Antippen einer Spielart geschah (Auswahl speichern, Startseite auffrischen)
```js
function mdOpen(){const f=$("md"),q=f.getBoundingClientRect(),z=q.width/f.offsetWidth||1,l=$("mdl"),b=$("mdb"),u=$("mdu"),vh=innerHeight/z,ft=q.top/z;
  u.innerHTML=GRP.map(([t,ks])=>'<div class="mdg" role="group" aria-label="'+(t||"Spielarten")+'"><div class="mgh" aria-hidden="true">'+t+'</div><div class="mgc">'+ks.map(k=>'<button class="mo'+(k===GEWAEHLT?" on":"")+'" role="option" aria-selected="'+(k===GEWAEHLT)+'" data-m="'+k+'"><span class="t"><b>'+MD[k].n+"</b><small>"+KURZTEXT(k)+"</small></span>"+VORSCHAU(k)+"</button>").join("")+"</div></div>").join("");
  // Opens above the field when it fits; otherwise it starts exactly at the safe top line and scrolls
  const top=safeTop(),bot=Math.max(8,parseFloat(getComputedStyle(document.body).paddingBottom)||0),gb=parseFloat(document.documentElement.style.getPropertyValue("--gapb"))||0,room=vh-top-bot;
  b.style.left=q.left/z+"px";b.style.width=q.width/z+"px";b.style.top=b.style.bottom=b.style.maxHeight="";l.hidden=false;
  if(b.offsetHeight<=ft-6-top)b.style.bottom=(vh-ft+6+gb)+"px";else{b.style.top=top+"px";b.style.maxHeight=room+"px"}
  f.classList.add("open");f.setAttribute("aria-expanded","true");
  // The chosen type is in view: in the middle of the list unless it is near one of the ends
  const on=u.querySelector(".mo.on");u.scrollTop=0;
  if(on){on.focus({preventScroll:true});u.scrollTop=(on.getBoundingClientRect().top-u.getBoundingClientRect().top)/z-(u.clientHeight-on.offsetHeight)/2}mdMore()}
function mdMore(){const u=$("mdu");$("mdb").classList.toggle("more",u.scrollHeight-u.scrollTop-u.clientHeight>12)}
$("mdu").addEventListener("scroll",mdMore,{passive:true});
$("mdl").onclick=e=>{const o=e.target.closest(".mo");if(o)UEBERNEHMEN(o.dataset.m);if(o||e.target.id==="mdl"||e.target.closest("#mdx"))mdClose()};
```
Der Maßstab des iPads (`z`) wird aus dem Feld gemessen, eine Variable des Spiels ist dafür nicht nötig. Heißt der Textblock im Eintrag im Spiel nicht `.t` (in Wordle `.tx`), die Klasse anpassen.

## Prüfen vor dem PR
- Alle drei Farbmodi, dazu 430×932, 390×844, 375×667 und iPad hochkant und quer.
- Jede Spielart steht genau einmal im Dialog und in der Bestenliste: Anzahl in `MDK` gleich Anzahl in `MD`.
- Auch bei der letzten Spielart: Dialog öffnen, sie ist sofort zu sehen. Ganz nach unten scrollen, der letzte Eintrag ist vollständig sichtbar und der Pfeil weg.
- Kopf und ✕ bleiben beim Scrollen stehen. Tipp auf Kopf und Überschrift schließt nicht, ✕ und Tipp daneben schließen.
- Nichts liegt über der sicheren Oberkante, die Startseite hat sich nicht verschoben.
- Tagesrätsel, Bestenlisten und angefangene Spiele sind unverändert.

## Release
- `APP_VER` erhöhen (bei Brücken über das Argument von `build.sh`) und in `WHATS_NEW` ergänzen: **„Spielart-Auswahl nach Gruppen“** · „Ähnliche Spielarten stehen jetzt beieinander, von klassisch bis ganz anders.“ Ohne Gruppen passt **„Spielart-Auswahl mit mehr Platz“**.
- Zu jeder Änderung ein spielbares Artefakt mitliefern.
- **Vor jeder Übernahme nach main (Live-Gang) Jo fragen.** Danach nur kurz „Live: <Spiel> vX“.

## Änderungen an dieser Anleitung
Neueste oben, Zeiten in deutscher Zeit.

- **23.12.2026, 08:45:** Anleitung angelegt (Stand Wordle v2026-12-23.1).
