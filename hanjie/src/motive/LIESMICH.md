# How the stock of pictures was made

Not needed for the build, only to change or add motifs. The scripts ran in a scratch folder; paths inside them point there.

1. `motive.txt`: chosen motifs (names of the Fluent Emoji by Microsoft, MIT licence).
2. `raster.js`: turns each motif into cells for every board size (npm packages `@iconify-json/fluent-emoji`, `@iconify-json/fluent-emoji-flat`; German names from `cldr-annotations-full`).
3. `bank.js <size>` (5, 10, 15, 20, h3 to h6): keeps what can be solved without guessing and measures how hard it is. Needs `src/hanjie-core.js` as a module.
4. `pack.js`: German names from `namen.js`, levels, writes `motive-1.js`.
5. `sheets.js`: the pictures, twelve per file, into `bilder/`. The game shows them as a fine mosaic (`mosaic()` in `../varianten.js`).
