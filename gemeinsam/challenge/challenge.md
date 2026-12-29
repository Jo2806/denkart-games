# Challenge

Several players solve the same puzzle at the same time and see each other's times in a ranking (Jo, 2026-12-29). The server: `server/README.md`.

- Visible for everybody since 2026-12-29 (Jo), in all 24 games since 2026-12-29.16. With an empty `server.txt` it stays switched off. Games that do not take part yet are faded in the Challenge half.
- **Update first:** only if the app does not know the game or the variant of an invitation (Jo), it looks whether the start page or this game has a newer version (`newer`), offers it and opens again after it (`ch-inv` in the session). The page behind the link can not see the version of the app, so it carries a folded hint.
- **Rules:** one start for everybody, whoever is late has less time. No pause, no daily puzzle, and none of the variants with a "-" in `MODES` (time trial, duel, Hinterlistig, Hinterhalt: they can not be compared). Leaving means giving up. No high scores and no statistics. The host chooses what is allowed: Prüfen (yes unless switched off, `nock`) and Tipp (no unless switched on, `tips`); what is not allowed is grey and locked. The extra time for a tip counts in the ranking (`pen`) and survives loading the page again. It closes 3 hours after the start. The clock follows the time of the server.
- **Live or Flexible** (Jo, 2026-12-29): Live = one start for everybody. Flexible = `s.until` is set: everybody starts between `start` and `until`, the time counts from the own start (`begin` of the player, given by the server with the puzzle). Whoever does not start in time has no result. `later()` = take part later with an optional reminder (`r` in the stored entry), `way()` = the three steps to the calendar. The calendar has the groups "Einladungen", "Wartet auf dich" (what ends first on top) and "Kommt noch" (what starts first on top) under the tab "Offen", and what was played (newest first, own playing time) under "Gespielt"; it always opens with "Offen" (Jo, 2026-12-30). A label in the corner shows the time left, the lower edge is the bar of the period; both only while someone can still play.
- **Bar at the bottom of the start page** (Jo, 2026-12-30): `badge()` fills it every half second if something changed. While something waits (can be played now, or an invitation without an answer) `html.chwt` gives it the warm ground, the calendar shows how many (also `#chn0` at the tab "Challenge") and the second line the one that ends first; otherwise it says "Meine Challenges" and what comes next. It must never be higher than the bar under "Spielen": only what is in it and its ground change. The small pictures of the way (`steps()`) use the same `foot()`.
- **Files:** `challenge.js` and `challenge.css` go into the start page and the games in `MODES` with `einbauen.py`. `server.txt` holds the address of the server; empty = the mode is off everywhere.
- **Older apps must go on working.** Calls and stored forms are only extended. If the form of a puzzle changes so that an older app can't read it, raise `fmt` in `invite()` and `known()`.

- **Called off:** the host is asked first (`offQ()`). The server then sends the others the words their app handed over with the reminder (`offTitle`, `offBody`), only to phones that allow notifications; everybody sees a window once in the app (`offW()`, `offs()`).
- **Friends (Jo, 2026-12-29):** `ch-id` is the secret player ID of this app, `ch-fr` the friends by `pid` (`n` their name, `a` own name for them, `t` last played, `b` blocked). `learn()` adds whom one invited and who accepted, and who invited oneself; others only by "Merken" in the result. Names are shown through `nm()`/`hn()`, so an own name holds everywhere.
- **Inviting:** `invite()` (settings), `whom()` (friends and "Neue Leute"), `linkP()` (share the link, only with new people), then `invited()` with the choice "Gleich starten" or "Später spielen". Without friends `whom()` is left out. When inviting, the start is now and moves along until a time is chosen (`sync()`), 15 minutes long (Jo, 2026-12-29); Live starts at the next full five minutes, at least five minutes ahead.
- **Accepting:** `inbox()` asks the server for invitations (`ch-iv`), at most once a minute. In a calm place `invs()` opens the page `invited()`; in a puzzle, while inviting and in the Creator (`creator/src/challenge.js`) `note()` shows a small banner with "Später" and "Ansehen". Put away (`ch-iw`, this session) it comes back as a page on the start page. No banner while a challenge is being played.
- **Later:** `later()` sets the reminder and shows with `how()` where to find the challenge again.
- Classes of these pages begin with `cy-`: short names collide with the CSS of the games.
- **Reminder on the phone:** `push()` hands the push address of the phone to the server for every open challenge, the server sends the words 5 minutes before the start (`ch-psh`), `denkart-sw.js` shows them and leads to the challenge (`tapped()`). The phone asks for permission only after a tap: once after inviting or accepting (`ask()`), later in the settings of the Challenge. On the iPhone only in the app on the home screen.

## A game takes part

1. Add its variants to `MODES` in `einbauen.py`, in the order of its strip `ueber/arten-<game>.webp`.
2. At the end of its script, after the line `// ---- This game in a challenge ----`, call `CHL.game({...})`:
   `what()` the chosen `{game, mode, size, level, zt}` (`zt`: size in numbers, like 9×9), `make()` the finished puzzle in the form of a saved game (or null), `wait(s)` the empty board behind the countdown, `open(z, start, code)` the puzzle, or what this player had filled in before a reload, `pause()`, `end()`.
3. A challenge is saved under a key of its own (`cgKey()`, Sudoku, Brücken and Netzwerk `SG()`), so that the game saved before stays.
4. `#go` invites while `CHL.mode`; `showStart()`, `pzSet()`, `pzHome()`, the clock and the end of the game ask `CHL.on`. See Sudoku: search for `CHL`.

- **Wordle and Kalkule:** `size` is the length. Everybody looks for the same word, so the words and the keyboard of Wordle are in the language of the host (`CH_L`), and the window names that language where it is another one. Who runs out of tries has lost (`CHL.end(ms,true)`).
- A game may look for its puzzle in a worker: then `make()` returns a Promise.

## Only in the installed app (Jo, 2026-12-29)

Nobody plays a challenge in the browser. `INST` in `challenge.js` is true only in the installed app; everywhere else the Challenge half and an invitation open `need()`: code, way into the app, installing. The page behind the link (`server/src/page.js`) leads into the app by the code, because an iPhone never opens a link in an app on the home screen, nor does Firefox on Android; only Chrome on Android gets a button. "Einladung einfügen" in the calendar takes the code out of the clipboard and opens the invitation at once. `einbauen.py` also writes `server/src/spiele.js`, the names of the games and variants for that page: run it after changing `MODES`, a name or a text used there.

## Picture above the link

The app of the inviting player draws a JPEG of 1200 x 630 (`card()` in `challenge.js`: logo, "Challenge", who invites, game, variant, size and level with their signs, the period in the gold band; Jo's choice, 2026-12-29; WhatsApp shows it whole or only its middle square, so all that matters stands between x 285 and 915) and hands it over as `pic`. The server serves it at `/c/CODE.jpg` and names it in the page (`og:image`), so WhatsApp and others show it. Without a picture (old app, no strip loaded) the preview has only words.

The Creator has no copy of the block: `creator/src/challenge.js` only watches `ch-l`, shows a short window when a challenge begins and leads to the start page, whose `watch()` then opens the real window. A change to `open`, `near` or `watch` has to be made there too.
