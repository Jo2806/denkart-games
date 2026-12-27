# How the stock of pictures was made

Not needed for the build, only to change or add motifs. The scripts ran in a scratch folder; paths inside them point there.

1. `motive.txt`: chosen motifs (names of the Fluent Emoji by Microsoft, MIT licence).
2. `raster.js`: turns each motif into cells for every board size (npm packages `@iconify-json/fluent-emoji`, `@iconify-json/fluent-emoji-flat`; German names from `cldr-annotations-full`).
3. `bank.js <size>` (5, 7, 10, 15, 20, h3 to h6): keeps what can be solved without guessing and measures how hard it is. Needs `src/hanjie-core.js` as a module.
4. `pack.js`: German names from `namen.js`, levels, writes `motive-1.js`. Its 5x5 stock is no longer used.
5. `sheets.js`: the pictures, twelve per file, into `bilder/`. The game shows them as a fine mosaic (`mosaic()` in `../varianten.js`).

## Which motifs the game uses (since 2026-12-27)

Players could not recognise many motifs, above all on small boards. So the game no longer uses all of `motive-1.js`, only what `../motive-auswahl.js` names (the build puts that file into the page):

- `auswahl/hand.txt`: motifs drawn by hand for Klein (7x7), Mittel (10x10) and small honeycombs, as rows of colour letters. The letters after the number are the colours that stay empty in puzzles with one colour (eyes, windows). Each number is a motif of `NAMES`, so the finished picture exists already.
- `auswahl/keep.txt`: motifs chosen by eye from `motive-1.js` per size; lines with `+` are used only in Zwei Farben and Bunt. With one colour the whole outline stays, only holes inside the motif may be empty.
- `auswahl/mk.js`: checks that everything can be solved without guessing, sets the levels, writes `motive-auswahl.js`. It needs the lists of possible colour choices (`ok_<size>.json`) in the scratch folder: `auswahl/cand.js` makes those lists; `auswahl/view.js` draws an overview to look at.
