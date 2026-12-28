# Creator (Druckmodus)

Wizard that makes printable puzzle booklets from the games. Test version, not linked from the app yet.

- `creator.html` is built. Change `src/` and run `python3 bauen.py` (`--test DIR` also writes the page for the test artifact).
- `python3 einbauen_motoren.py` copies the generators out of the game pages into `src/motoren.js` and the variants into `src/varianten.json`. Run it when a generator or a variant of a game changes, then `node beispiele.js` (small example of every variant) and `bauen.py`.
- `python3 einbauen_schrift.py` makes the embedded subset of Geist and, for headings, Outfit (`src/schrift.js`, licences in `schrift/`).
- `src/spiele.js`: size of a cell in mm (`c`), sizes, drawing and basic rules of every game. Brücken has the spacing and frame of the Brücken Generator (repo Games, `hashi-src/`): keep it. All puzzles of a game have the same cell size.
- `src/regeln.js`: rules of the variants for paper, and the variants that do not work on paper (`OHNE`).
- `src/motive.js`: a small picture for every variant, for the rules pages. A new variant needs one (without it the example puzzle is shown) and a rule in `regeln.js`.
- `src/buch.js`: paper, layouts, order of the pages, page drawing, sheets for the printer. `src/pdf.js`: PDF writer. `src/app.js`: the wizard. `src/ansicht.js`: full screen view of the pages, `gross(page)`.
- Demo (`dk-demo`): the whole wizard works, only printing, sharing and saving belong to the full version.
