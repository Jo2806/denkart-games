# Denkart Games

Puzzle and thinking games as one web app for iPhone and iPad (plain HTML, CSS and JavaScript, no server). The user interface is in German.

## Layout

| Path | Content |
|---|---|
| `index.html` | Start page: tiles for the games and the two shared settings |
| `ueber/` | Pictures for the tour "Über Denkart" on the start page |
| `video/` | Short film for "Über Denkart" and its poster |
| `sudoku/` | Sudoku, a self-contained game with its own version, icons and Service Worker |
| `bruecken/` | Hashi (called Brücken until 2026-12-24; folder and keys keep the old name). Edit the files in `src/`, then run `./build.sh <version>`; it writes `bruecken.html` |
| `wordle/` | Wordle |
| `schiffe/` | Bimaru (called Schiffe until 2026-12-24, before that "Schiffe versenken"; folder and keys keep the old name) |
| `slitherlink/` | Slitherlink, one closed way (draft name "Rundweg"). Edit the files in `src/`, then run `./build.sh <version>`; it writes `slitherlink.html` |
| `kakuro/` | Kakuro in nine variants. Edit `kakuro.html` directly |
| `kazu/` | Kazu, reach a number by calculating (draft name "Zielzahl") |
| `hanjie/` | Hanjie, pictures from numbers (draft name "Nonogramm"). Edit the files in `src/` |
| `tsunagi/` | Tsunagi, connect computers with a server (draft name "Netzwerk") |
| `denki/` | Denki, switches and lamps (draft name "Schaltkreis"). Edit the files in `src/`, then run `./build.sh <version>` |
| `gemeinsam/band/` | The band of the games at the bottom of every start screen, one source for all ten |
| `gemeinsam/` | Guides that apply to every game: look (`darstellung.md`), end of a game (`spielende.md`), update notice (`update-hinweis.md`), order, groups and dialog of the game types (`spielarten.md`). They were written for the Games repository, so paths in them still name its files |

Each game stays in its own folder and is developed on its own. The address of a game is `<folder>/<folder>.html`; the start page relies on that.

The previous versions in [Jo2806/Games](https://github.com/Jo2806/Games) stay online for now. Changes made there do not arrive here by themselves.

## Rules for a game

- **Shared settings** are set only on the start page and stored in `localStorage`. A game reads them and shows no control for them:
  - `dk-th`: `dark` (default), `light` or `contrast`
  - `dk-clk`: `"1"` hides the clock, anything else shows it
  - `dk-zoom`: `"0"` turns off the zoom, anything else leaves it on (Jo, 2026-12-24: on by default)
- All other settings, scores and saved games belong to the game and keep its own key prefix (Sudoku `sd-`, Wordle `wq-`, Bimaru `sv-`, Hashi `hb-`, Slitherlink `rw-`, Kakuro `kk-`, Kazu `zl-`, Hanjie `hj-`, Tsunagi `ts-`, Denki `sk-`). The prefixes are the same as in the old versions, so keep them: old scores depend on it.
- **Start screen** (Jo, 2026-12-23): all games share the same layout and the same CSS block (`/* ---- Start screen`). Change it in all of them; what belongs to one game only stands below it under "Only this game".
  - The title is a large wordmark like the one on the start page: the name with a gold second part, below it the line with the ring and "Denkart".
  - The trophy (`#hs0`, high scores), the chart (`#st0`, statistics) and the gear (`#xs0`, settings of the game) sit together at the top right, 44 px each with a 26 px icon and a gold frame (Jo, 2026-12-24; larger buttons and a head with a row of its own were rejected). They never move or shrink the title or anything else: `fitTop()` makes them a little smaller where the title needs the room. Only the long title of Slitherlink is drawn smaller on some low screens, in its place. A link to `../#einstellungen-<game>` opens the shared settings (Wordle, Hashi and Slitherlink have one in their settings); "back" there returns to the game.
  - One block with a gold frame holds everything there is to choose. Its gold head (`#md`) shows the game type: small example, name, rule and the button "15 Spielarten" with a small arrow. The whole head opens the list, and the number comes from the list itself. The options follow below as rows.
  - Buttons (`#two`): "Neues Spiel" is gold. When a game is saved, "Weiterspielen" stands beside it on the right, half the width each, in gold, and "Neues Spiel" only keeps a gold outline (Jo, 2026-12-24). So everything stays in the same place with and without a saved game; the screen without one is the measure. `ctFit()` shortens the line below "Weiterspielen": difficulty and size go first, type and time stay.
  - **Band of the games** (`#dkbd`, Jo, 2026-12-24): all games as pearls on a gold line, the current one in the middle, in the order of the start page (`dk-ord` too). Pearl and name grow and shrink with the finger, in the middle the example plays once. Swiping only browses, a tap opens the game. "Alle Spiele" (`#alle`, leads to `../`) stays clearly visible and exactly centred below it, because Jo doesn't want the start page to be forgotten; the copyright takes two lines on a phone. CSS, script and pictures come from `gemeinsam/band/`: change `band.css`, `band.js` or a tile in `index.html`, run `python3 gemeinsam/band/einbauen.py`, then raise the version of every game and run the `build.sh` of those that have one.
  - The last row holds "© 2026 Denkart Games" on the left and the version on the right.
  - Nothing scrolls: `fitStart()` adds the classes `f1` to `f4` one after another until everything fits, then scales the example into its box (`--ds`). The variables of the block start with `--s-`, so they don't get in the way of a game's own. On a tablet in landscape the title is on the left and the block on the right.
- **Game screen** (Jo, 2026-12-23): all games share the same head and the same CSS block (`/* ---- Game screen`, names and variables start with `gs-`). Change it in all of them.
  - Bar with the gold home button, level and size, help, high scores and clock. Below it the wordmark on the left, the progress on the right and the line with the ring. `gsHead(type, size, count, progress)` fills it. While a variant is tested, its strip takes the place of the wordmark, so nothing moves.
  - The board lies on one tile (`.gs-tile`), the keys on another (`.gs-keys`). The page behind is darker and the tiles have the ground colour, so the board keeps its contrast. No black border around the tiles in Kontrast. The elements of the board itself (grids, lines, islands, cells) don't change with the look.
  - Sudoku and Hashi are always centred between the head and the keys. The letters in Wordle always keep a distance to the edge of the tile. The head must not take space from the large boards (Mega); low screens get a flatter one.
  - In the installed app on iPhone and iPad (`html.gt`, set from `navigator.standalone`) the head starts 32px below the status bar (22px on low screens, 24px on the iPad), because iOS blurs the zone above. The head is 8px flatter there to give back part of the height.
  - **Pause** (Jo, 2026-12-24): below "Weiterspielen" stands "Spiel abbrechen" (`#pzx`). It asks first (`#pzk`, in the same place), then deletes the saved game and leads to the start screen of the game. An aborted game counts nowhere, a duel in Bimaru neither as won nor lost ("Aufgeben" there still counts as lost). Same block in every game.
  - "Prüfen" looks like the other keys and turns gold (class `due`) once there is something complete to check.
- **Statistics** (Jo, 2026-12-24): a page of charts in every game, opened with `#st0` on the start screen and with `#stb` in the head of the game screen, right of the high scores (Jo, 2026-12-24); there it shows the variant being played (`SX.now()`). A variant name too long for the head gets smaller (`gsFit()`) or a short form. They are not in the settings any more. Same CSS block (`/* ---- Statistics`, names start with `sx-`) and same script block (`STAT`) in every game; what differs is in `SX` above it: sizes, levels, the old lists and counters.
  - Every finished game calls `STAT.add({m,z,l,t,...})` once: type, size, level, time. Wordle also gives tries, won or lost, and the words of a Zeitrennen; the duels in Bimaru give won or lost. A new game or a new type needs nothing but this call and `SX`.
  - `<prefix>stat` holds the games since 2026-12-24 and, taken over once, what the high scores still knew of older ones. A list with 20 places filled holds only the best games, so it counts for number and shortest time but not for average and longest. The old counters (`-n-`, `-b-`, `sv-duel…`) go on; the larger number counts. Where older games lack a detail, the chart says "33 von 63".
  - When the start page takes in old lists (`dk-imp` changes), the game reads its lists again.
  - A tap on a type shows the numbers of this type only. The time scale grows by factors, so Klein stays readable beside Mega.
- **Zoom** (Jo, 2026-12-24): two fingers enlarge the board in Groß and Mega, in every game except Wordle and Kazu; never in Klein and Mittel. The same block "Zoom" stands in Sudoku, Hashi, Bimaru, Slitherlink, Hanjie, Tsunagi and Denki, what differs is in `ZG` above it; Kakuro has its own older version of it. The duels in Bimaru don't zoom.
  - A second finger takes back everything the first one has begun, so a zoom never draws. For that the first cell in Sudoku, Kakuro and Bimaru only counts when the finger lifts or reaches the next cell.
  - One finger moves the enlarged board where it has nothing else to do: Sudoku, Kakuro, and on the water in Hashi. In Bimaru, Slitherlink and Hanjie it always draws and in Tsunagi it always turns cells, there two fingers move the board.
  - The numbers at the edge in Bimaru and Hanjie (`stick()`, not in Waben) stay in view and move along with their rows and columns.
- **High score lists** (Jo, 2026-12-24): the same block in every game, in the CSS and in the script (`High score lists`, names start with `bl-` and `BL`). Change it in all of them; what differs stands in `HL` above it (sizes, values, texts, what a tap shows).
  - The card at the top is a small version of the block on the start screen: variant with picture, button "15 Spielarten", sizes. The button opens an overview with the best result of every variant and size, a tap there opens that list. Places 1 to 3 stand on the podium, the others follow as rows. It stays compact (Jo: the first draft was too large).
  - A gold arrow and one line of text show that an entry can be tapped (solution in Sudoku, Kakuro and Bimaru, course of the game in Wordle). Hashi and Slitherlink store no solution, so they have no arrows.
  - The block only reads the scores. Only `hsAdd()` and the reset (`HL.clear`, offered on the start screen, with a question first) write them. Don't change keys or format: the old entries depend on it.
- **List of variants:** the preview pictures lie on one rounded tile (66px, `.mo svg`), same CSS block in Hashi, Wordle, Bimaru, Slitherlink and Kakuro. Kakuro has only one variant so far and no list. Sudoku has only five variants and keeps its large pictures without a tile (Jo, 2026-12-23).
- **Icons:** the same block in every game and on the start page. `IC(name, size)` draws both styles, the CSS shows one: filled in Dunkel, strong outlines in Hell and Kontrast. The drawings inside the cards of "Über Denkart" keep their own.

## Kakuro

- **Rules of every puzzle** (Jo, 2026-12-24): no digit twice in a run, and every combination of digits only once in the whole puzzle, across and down together and in any order (a 6 as 2+4 only once). Every puzzle has exactly one solution and can be solved without guessing.
- **Variants:** a puzzle is its solution, the variant (`mode`) and, for three of them, marks (`x`: hidden sums, even or odd, larger or smaller). Everything else follows from these in `geo()`. Rules between two cells are in `G.pair`, products and hidden sums in `G.tp`; solver, notes and hints read only these. Every puzzle also needs its variant: without the rule or the marks at least 15 % of the cells stay open (a weaker one is taken only when the time runs out).
- Malnehmen (products up to four digits, runs up to 4 cells) and Sechsecke have no Mega. Plus und Mal multiplies only runs of up to 3 cells (4 in Klein). Verdeckte Summen in Mega are made from the stock of Klassisch, Abstand in Mega comes from its own stock.
- Leicht in Mega comes from a stock inside the page, because generating it takes too long on a phone. Schwer in Mega falls back to a stock.
- Groß and Mega can be zoomed with two fingers inside the board tile and moved with one. There a cell is selected when the finger lifts, not when it touches.
- The line above the digits (`#km`): hint and combination buttons always stay in the page and only fade. Replacing one by the other left holes in the text on the iPhone.

## Start page

- **Tiles** (Jo, 2026-12-24): ten games in two rows, swiped sideways column by column. In the document the tiles stand column by column: Sudoku, Kakuro | Hashi, Slitherlink | Wordle, Kazu | Bimaru, Hanjie | Tsunagi, Denki. The next column peeks in at the edge, and the line with the ring (`#rl`) shows the position. A tablet shows all ten without swiping: five columns in landscape, rows of 3, 4 and 3 in portrait (`.brk` starts a row). `dk-at` in `sessionStorage` brings the player back to the column of the last game. A new game needs a tile, the band in every game (`gemeinsam/band/einbauen.py`; its page needs the empty `#dkbd` and the markers of both blocks), a switch in `.hs`, an entry in `PARTS` and in the pattern of `route()`, and its cards in "Über Denkart" (`KD` counts the variants). `GAMES` stays as it is: it only takes in lists of the four old single games.
- **Own order** (Jo, 2026-12-24): holding a tile lifts it, and dragging it onto another place swaps the two games; at the edge the row scrolls along. `dk-ord` in `localStorage` holds the order (folder names), games it does not know yet come last. "Reihenfolge zurücksetzen" in the settings brings the original order back.
- **Selecting a game** (`pick()`): the tile gives way, gives a short vibration, grows and settles, the example of the game plays once (`.play` rules), then the game opens. The game opens the moment these animations end. `dk-tap` in `sessionStorage` tells the game when the tile was tapped, so it ignores a late second tap (script in the head of every game).
- **Vibration:** Android uses `navigator.vibrate`. Safari on the iPhone has no such call, so a transparent `<label>` over each tile forwards the real tap to a hidden `<input type="checkbox" switch>`, whose toggle gives the native tick. Calls from script do not work, and iPads have no vibration motor.
- **Wordmark** (`.logo`): plain text in Geist. "Games" sits under "art"; the line with the ring is an island and a bridge from Hashi.
- **Names on the tiles** (Jo, 2026-12-23): the wordmark of each game, small: same font, weight, spacing and gold second part as `.gs-wm` in the game.
- **"Über Denkart"** (`#ab`, button at the bottom right): a tour of cards that are swiped sideways, one per screen. The first card holds the version and "Was ist neu". `TOUR` in the script lists the chapters and cards; every size is in `em`, so one font size scales a card to the screen. Headings use Outfit (`--fd`), everything else Geist. No development times, milestones or technology here (Jo, 2026-12-23): it presents the games, their variants and how to play them, and ends with good wishes.
  - **When a game changes, the cards change with it** (Jo, 2026-12-23): check variants, controls, numbers and screenshots in the same pull request, and raise the `APP_VER` of the start page.
  - The variants (`kinds()`) repeat names and rules from the list in each game, and `ueber/arten-<game>.webp` holds their icons in the same order. When a game gets a new variant, update both and the numbers on the cards.
  - The Service Worker keeps the pictures. After changing one, raise `PV` in the script.
  - **Film** (`film()`, button on the first card): `video/denkart-games.mp4`, 39 seconds with a German voice, loaded only after a tap. No native controls (Jo, 2026-12-23): on the iPhone they stayed too long over the picture. A tap pauses and goes on. The film fills the screen without bars, the close button lies on the picture (Jo, 2026-12-23): it is 1080x2192, its edges are plain `#1b1c1e` like the player, and the top right corner stays free. The Service Worker leaves it alone, because Safari requests videos in parts. After changing it, raise `VV`. The end of the film says that a computer voice speaks; the licence of the voice (Supertonic 3, OpenRAIL-M) requires that. It shows all ten games; check it too when one of them changes a lot.
- **App icon:** `denkart-icon.svg` is the source (four tiles, one gold; together 64 % of the edge, Jo 2026-12-23); the PNG files in 180, 192 and 512 px are rendered from it.
- **Old scores** (`imp()`): the old games in Jo2806/Games copy their scores as text (`DENKART1{...}`), the settings of the start page take it in. Lists are merged as in `hsAdd()` of each game (top 20, no duplicates); `dk-imp` remembers which counters are already included. If a game changes the format of its scores, change `imp()` too.
- The start page and the games start offline after the first visit.

## Versions and updates

- Every page has its own `APP_VER` (`YYYY-MM-DD.N`), shown at the bottom right (start page: on the first card of "Über Denkart"), and its own `WHATS_NEW` list. Raise the version and add an entry with every change; this is all a game has to do.
- **Installed version:** Service Workers serve every page from a cache (`denkart-page`, `sudoku-page`, ...), so a page changes only after a tap on the blue banner.
- **Tablet in landscape:** `(orientation:landscape) and (min-width:900px) and (min-height:600px)` puts title and example on the left and the options on the right (start page: three columns of tiles). iPadOS ignores the manifest's portrait lock, so check both orientations.
- **Android:** the start page shows "App installieren" when Chrome sends `beforeinstallprompt`. `denkart-icon-maskable-512.png` is the icon Android crops itself (all content inside the inner 80 %). In every game the back key closes an open dialog first, then leads to the game's start screen.
- **One update for everything:** the start page compares the installed pages with the ones online, shows one banner and stores all newer pages with one tap. Nothing opens by itself after that (Jo, 2026-12-23): "Was ist neu" on the first card of "Über Denkart" gets a gold dot, and `dk-neu` remembers what is new until the player looks. It shows one card per game, changed ones first. It follows the rules in `gemeinsam/update-hinweis.md` within every card: all versions back to the first one, those newer than the last one seen (`<prefix>-ver`, start page `dk-ver`) marked "Neu" and open, older ones folded. The games do the same since 2026-12-24 (Jo): the banner in a game appears as soon as any installed page is older than the one online, and a tap stores all newer pages. The page only reloads if this game itself is newer, and the open puzzle then opens again (`<prefix>-upres`, paused if it was paused). The block "Update for everything" is the same in every game except `UPD_ID` and `updKeep()`; a new game needs it and has to be added to `UPD_ALL` in all of them and to `PARTS` in `index.html`. Nothing opens by itself after an update there either; the game only notes in `dk-neu` that there is something new. A Service Worker of a game must let requests for the other pages go straight to the network, otherwise the check sees old copies.
- **Form of the entries:** the start page reads `WHATS_NEW` as text. Each version starts on its own line as `"YYYY-MM-DD.N":[`, the list ends with `};` on its own line, and each entry has `h:"title"` directly followed by `t:"one sentence"` (optional), both in double quotes.
