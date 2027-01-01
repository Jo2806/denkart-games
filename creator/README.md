# Creator (Druckmodus)

Wizard that makes printable puzzle booklets from the games. Test version, not linked from the app yet.

- `creator.html` is built. Change `src/` and run `python3 bauen.py` (`--test DIR` also writes the page for the test artifact).
- `python3 einbauen_motoren.py` copies the generators out of the game pages into `src/motoren.js` and the variants into `src/varianten.json`. Run it when a generator or a variant of a game changes, then `node beispiele.js` (small example of every variant) and `bauen.py`.
- `python3 einbauen_schrift.py` makes the embedded subset of Geist and, for headings, Outfit (`src/schrift.js`, licences in `schrift/`).
- `src/spiele.js`: size of a cell in mm (`c`), sizes, drawing and basic rules of every game. Brücken has the spacing and frame of the Brücken Generator (repo Games, `hashi-src/`): keep it. All puzzles of a game have the same cell size.
- `src/regeln.js`: rules of the variants for paper, and the variants that do not work on paper (`OHNE`).
- `src/motive.js`: a small picture for every variant, for the rules pages. A new variant needs one (without it the example puzzle is shown) and a rule in `regeln.js`.
- Colour or black and white (`B.ton`: `bunt` or `grau`): every drawing says both with `fb(colour, grey)`; `BUNT` is set by `aufbau` and `seite`. Rules that name colours are written for grey and turned into the colour words by `bunteRegel` (`src/regeln.js`); the small pictures of the variants by `MF` (`src/motive.js`). A grey book holds no colour at all, the cover included.
- Theme: in a colour book the inner pages take the colour of the cover in one of four styles (`B.stil`, `th`, `ornament` in `src/buch.js`). A black and white book has four styles of its own (`B.stilG`): lines only, grey areas, the motif, a pattern for each game (`muster`). A new motif for the cover needs a strip in `ornament`.
- Own colours (Jo, 2026-12-30): the ninth circle in "Layout" sets `cover.farbe` to `eigen` and `cover.eigen` to `{h,m,k}` (hue of the background, hue of the pattern, strength). `farbVon(cover)` gives all tones of a cover, never read `FARBEN` or `AKZENT` directly for it. The lightness is fixed, so everything stays readable.
- Steps: games, format, content, parts ("Aufbau": cover, contents, rules, solutions, back, number of pages), layout (looks only), pages, preview. Leaving out a part keeps the number of pages and makes room for puzzles; pages changed by hand stay.
- "Welche Spiele?" in the step content (Jo, 2026-12-30): tap a game to exchange it (`tausche`), the plus adds one. Format, number of pages, levels, sizes and looks stay; the name of the game in the title and its motif change too. In a book changed by hand every page is exchanged in its place, so the solutions can make it longer; the message says so.
- `src/titel.js`: cover and back page. `BILD` holds one picture per game (its core idea, not a whole puzzle), five that combine the games of the book (`KOMBI`, with real puzzles as cards) and ten for every book (`ALLG`); `motive(B)` lists those on offer. A new game needs a picture in `BILD` and a strip in `ornament()` in `buch.js`. The logo is on every cover (Jo). 6 mm stay free all around, because printers at home cannot print to the edge.
- `src/buch.js`: paper, layouts, order of the pages, page drawing, sheets for the printer. `src/pdf.js`: PDF writer. `src/app.js`: the wizard. `src/ansicht.js`: full screen view of the pages, `gross(page)`.
- "Drucken" writes the sheets as SVG into the page (`druckSeiten`, `alsSvg`) and calls `window.print()`. Landscape sheets are turned upright. If the call is ignored (no `beforeprint` within a second), the PDF goes to the share window or is saved.
- The wizard itself follows the theme of the app and Dunkel/Hell: `bauen.py` puts in `gemeinsam/farbwelt/farbwelt.js`, `stil.css` has the colours of `.lt` (Hell) and `.hc` (Kontrast). Small pictures use `var(--gold)`, `var(--pap)` and so on, never fixed colours. Whatever shows or prints the book keeps its colours: `data-fix` on the element. Do not use the class `r`, Titan clears its background.
- Tablet (Jo, 2026-12-30, layout 3 of three): from 700 px on everything starts at one left edge. In landscape the first page of the book stays on the left in every step (`#dh`, `heftBild()`, called by `zeige` and `merke`) and follows every change; the last step has the booklet there instead (`.hf`). Phones stay as they are.
- Typing on a touch screen: iOS lays the keyboard over the page and pushes the page up. While a field in `main` has the keyboard (`html.tipp`, below `kopfPassen` in `src/app.js`), `#app` is only as high as the room above it and the footer is hidden. `test/tastatur.js` imitates the keyboard; a real iPhone must confirm it.
- Demo (`dk-demo`): the whole wizard works, only printing, sharing and saving belong to the full version.

## Languages

- All texts go through `$t()` and `$n()` (`gemeinsam/texte.md`), the translations are in `gemeinsam/texte/<language>/creator.json`. `bauen.py` puts them into `src/texte.js`; names and rules of the variants come from the files of the games (`VARL`). Rules that depend on colour or grey are put together in `src/regeln.js`; `regeltexte.js` lists all of them for the translation.
- A changed German text is a new key: change it in all five files in the same commit.
- Geist and Outfit have no Japanese or Korean characters. `schrift-ja.js` and `schrift-ko.js` (Noto Sans, licence in `schrift/`) hold them, are loaded only in these languages and must be published beside `creator.html` (`bauen.py --test` copies them). They hold only the characters of the app's texts and the usual ones for a title: run `einbauen_schrift.py` after new texts, and raise `?v=` in `schriftDatei()` (`src/app.js`) when the files change. The PDF embeds only the characters a book uses.
- Japanese has no spaces: `stuecke()` and `wrap()` in `src/zeichnen.js` decide where a line may end.
- Paper: Letter in the USA, Canada and Latin American countries that use it (`papier0()` in `src/buch.js`), else A4.
- `passen()` in `src/app.js` makes a row of names smaller when a language needs more room.

## Start page in the test version

It also takes along "Entdecken" and the whole intro (played in a frame without storage, `testIntro()`), so run it again after a change there. `test/startseite.js` takes a copy of the app's start page with the choice "Rätsel spielen | Rätselbuch drucken" (`test/startseite.html`, only used by `bauen.py --test`). Playing and printing are ONE page there: class `dr` on `.hm` turns the pictures black and white, the stars into ticks and the two keys below into the bar, nothing may move (`startseite()` and `stMalen()` in `src/app.js`). Games that cannot be printed stay in their place, greyed out. Without the copy (`creator.html`) the old start screen `sSpiele()` is shown. Remove the folder once the choice is part of `index.html`. In the app the choice of the games is part of `index.html` (`PR`): it writes `lc-wahl` and opens `creator.html#format`; without a saved book or with step 0 the Creator sends the player back to the start page (`lc-zur` in `sessionStorage` opens the printing half there). `denkart-sw.js` keeps the newest `creator.html` for use without network.

## Auftrieb, Schräglage, Virenschutz (Jo, 2026-12-31)

`fusen`, `naname` and `boheki` are printable, `kanjo` (Datenring) is not, by Jo's choice. "Ausbruch" of Virenschutz stays out (`OHNE` in `src/regeln.js`): it is played day by day and has several solutions.

## Stausee, Magnete (Jo, 2027-01-01)

`damu` and `jishaku` are printable, in all variants but the daily puzzle. Ausparken, Schiebung, Wasserwerk (things to move and turn) and Umfüllen are not, by Jo's choice.
