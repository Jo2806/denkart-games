# Logitopia (Denkart Games)

- Work on one game stays inside that game's folder. `index.html` and `gemeinsam/` affect every game; change them only when that is the task.
- Exception (Jo, 2026-12-23): when a game changes, check "Entdecken" (`GI` in `index.html`: what the game is about, its variants and their rules; icons in `ueber/arten-<game>.webp`) and the intro (`gemeinsam/intro/intro.html`), and update them in the same pull request if a variant, a control, a number or a picture there is no longer right. If in doubt, update them.
- The numbers of games, variants and sizes in "Vollversion freischalten", "Entdecken" and the intro must always be right (Jo, 2026-12-26). When a pull request adds or removes a game, a variant or a size, run `python3 gemeinsam/demo/einbauen.py`: it counts them and updates `index.html` and `ueber/intro.html`, which is allowed for this from any game's work. `--pruefen` must report nothing before the merge.
- Texts exist in all languages (Jo, 2026-12-28): whoever adds, changes or removes a German text, in the app, a game, the Creator or the intro, does the same in every language in the same pull request (en, es, fr, ja, ko; guide `gemeinsam/texte.md`). `python3 gemeinsam/texte/einbauen.py --pruefen` must report nothing missing or left over before the merge. Check that the longer texts still fit on a small iPhone.
- Follow "Rules for a game" in `README.md` and the guides in `gemeinsam/`.
- Raise the `APP_VER` of the page you change. The app shows only one version, the one of `index.html` (Jo, 2026-12-30): raise it to the same new number in every update, also when only a game changed.
- Ask Jo before merging to `main`.
- A new entry in "Was ist neu" gets its translations in the same pull request (`gemeinsam/texte.md`, `neu.json`); `python3 gemeinsam/texte/einbauen.py --pruefen` must report nothing before the merge.
- Groups in "Was ist neu" (Jo, 2026-12-30): an entry in `index.html` about the Challenge gets `g:"challenge"`, one about the puzzle books or the Creator `g:"buch"`, after `t:"…"`. Without it, the entry stands under "Startseite".
