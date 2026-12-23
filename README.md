# Denkart Games

Puzzle and thinking games as one web app for iPhone and iPad (plain HTML, CSS and JavaScript, no server). The user interface is in German.

## Layout

| Path | Content |
|---|---|
| `index.html` | Start page: tiles for the games and the two shared settings |
| `ueber/` | Pictures for the tour "Über Denkart" on the start page |
| `video/` | Short film for "Über Denkart" and its poster |
| `sudoku/` | Sudoku, a self-contained game with its own version, icons and Service Worker |
| `bruecken/` | Brücken (Hashi). Edit the files in `src/`, then run `./build.sh <version>`; it writes `bruecken.html` |
| `wordle/` | Wordle |
| `schiffe/` | Schiffe (until 2026-12-22 "Schiffe versenken") |
| `gemeinsam/` | Guides that apply to every game: look (`darstellung.md`), end of a game (`spielende.md`), update notice (`update-hinweis.md`), order, groups and dialog of the game types (`spielarten.md`). They were written for the Games repository, so paths in them still name its files |

Each game stays in its own folder and is developed on its own. The address of a game is `<folder>/<folder>.html`; the start page relies on that.

The previous versions in [Jo2806/Games](https://github.com/Jo2806/Games) stay online for now. Changes made there do not arrive here by themselves.

## Rules for a game

- **Shared settings** are set only on the start page and stored in `localStorage`. A game reads them and shows no control for them:
  - `dk-th`: `dark` (default), `light` or `contrast`
  - `dk-clk`: `"1"` hides the clock, anything else shows it
- All other settings, scores and saved games belong to the game and keep its own key prefix (Sudoku `sd-`, Wordle `wq-`, Schiffe `sv-`, Brücken `hb-`). The prefixes are the same as in the old versions, so keep them: old scores depend on it.
- On the start screen the gear at the top left (`#xs0`) opens the settings of the game, the trophy at the top right (`#hs0`) the high scores. A link to `../#einstellungen-<game>` opens the shared settings (Wordle has one in its settings); "back" there returns to the game.
- The buttons at the bottom of the start screen (continue, new game, other game) follow each other directly. The first two have the same height; the way to the other games is 8px higher, because at equal height it looked smaller. A gold line with a ring at the left (`.dkl`, as in the wordmark) sets it apart from the two above. It sits in the middle between the two buttons, with more air (`--lg`) when no game is saved. The lower buttons keep their place in both cases.
- The last row of the start screen holds "© 2026 Denkart Games" on the left and the version on the right.
- The four start screens share one frame: title 40px with a gold second part, example, options in full width with labels on the left, buttons at the bottom.
- The last entry on the start screen of a game is "Anderes Denkart-Spiel spielen" (`#dkh`, with the four tiles of the app icon). It leads to `../`.

## Start page

- **Selecting a game** (`pick()`): the tile gives way, gives a short vibration, grows and settles, the example of the game plays once (`.play` rules), then the game opens. The game opens the moment these animations end. `dk-tap` in `sessionStorage` tells the game when the tile was tapped, so it ignores a late second tap (script in the head of every game).
- **Vibration:** Android uses `navigator.vibrate`. Safari on the iPhone has no such call, so a transparent `<label>` over each tile forwards the real tap to a hidden `<input type="checkbox" switch>`, whose toggle gives the native tick. Calls from script do not work, and iPads have no vibration motor.
- **Wordmark** (`.logo`): plain text in Geist. "Games" sits under "art"; the line with the ring is an island and a bridge from Brücken.
- **"Über Denkart"** (`#ab`, button at the bottom right): a tour of cards that are swiped sideways, one per screen. The first card holds the version and "Was ist neu". `TOUR` in the script lists the chapters and cards; every size is in `em`, so one font size scales a card to the screen. Headings use Outfit (`--fd`), everything else Geist. No development times, milestones or technology here (Jo, 2026-12-23): it presents the games, their variants and how to play them, and ends with good wishes.
  - **When a game changes, the cards change with it** (Jo, 2026-12-23): check variants, controls, numbers and screenshots in the same pull request, and raise the `APP_VER` of the start page.
  - The variants (`kinds()`) repeat names and rules from the list in each game, and `ueber/arten-<game>.webp` holds their icons in the same order. When a game gets a new variant, update both and the numbers on the cards.
  - The Service Worker keeps the pictures. After changing one, raise `PV` in the script.
  - **Film** (`film()`, button on the first card): `video/denkart-games.mp4`, 22 seconds with a German voice, loaded only after a tap. No native controls (Jo, 2026-12-23): on the iPhone they stayed too long over the picture. A tap pauses and goes on. The Service Worker leaves it alone, because Safari requests videos in parts. After changing it, raise `VV`. The end of the film says that a computer voice speaks; the licence of the voice (Supertonic 3, OpenRAIL-M) requires that. It shows scenes of all four games, so check it too when one of them changes a lot.
- **App icon:** `denkart-icon.svg` is the source (four tiles, one gold); the PNG files in 180, 192 and 512 px are rendered from it.
- **Old scores** (`imp()`): the old games in Jo2806/Games copy their scores as text (`DENKART1{...}`), the settings of the start page take it in. Lists are merged as in `hsAdd()` of each game (top 20, no duplicates); `dk-imp` remembers which counters are already included. If a game changes the format of its scores, change `imp()` too.
- The start page and the games start offline after the first visit.

## Versions and updates

- Every page has its own `APP_VER` (`YYYY-MM-DD.N`), shown at the bottom right (start page: on the first card of "Über Denkart"), and its own `WHATS_NEW` list. Raise the version and add an entry with every change; this is all a game has to do.
- **Installed version:** Service Workers serve every page from a cache (`denkart-page`, `sudoku-page`, ...), so a page changes only after a tap on the blue banner.
- **Tablet in landscape:** `(orientation:landscape) and (min-width:900px) and (min-height:600px)` puts title and example on the left and the options on the right (start page: four tiles in one row). iPadOS ignores the manifest's portrait lock, so check both orientations.
- **Android:** the start page shows "App installieren" when Chrome sends `beforeinstallprompt`. `denkart-icon-maskable-512.png` is the icon Android crops itself (all content inside the inner 80 %). In every game the back key closes an open dialog first, then leads to the game's start screen.
- **One update for everything:** the start page compares the installed pages with the ones online, shows one banner and stores all newer pages with one tap. Nothing opens by itself after that (Jo, 2026-12-23): "Was ist neu" on the first card of "Über Denkart" gets a gold dot, and `dk-neu` remembers what is new until the player looks. It shows one card per game, changed ones first. It follows the rules in `gemeinsam/update-hinweis.md` within every card: all versions back to the first one, those newer than the last one seen (`<prefix>-ver`, start page `dk-ver`) marked "Neu" and open, older ones folded. A game still shows its own banner while it is open and then updates only itself.
- **Form of the entries:** the start page reads `WHATS_NEW` as text. Each version starts on its own line as `"YYYY-MM-DD.N":[`, the list ends with `};` on its own line, and each entry has `h:"title"` directly followed by `t:"one sentence"` (optional), both in double quotes.
