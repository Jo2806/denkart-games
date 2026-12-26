# Denkart Games

- Work on one game stays inside that game's folder. `index.html` and `gemeinsam/` affect every game; change them only when that is the task.
- Exception (Jo, 2026-12-23): when a game changes, check the cards of "Über Denkart" (`TOUR` in `index.html`, pictures in `ueber/`) and update them in the same pull request if a variant, a control, a number or a picture on them is no longer right. If in doubt, update them.
- The numbers of games, variants and sizes in "Vollversion freischalten" and "Über Denkart" must always be right (Jo, 2026-12-26). When a pull request adds or removes a game, a variant or a size, run `python3 gemeinsam/demo/einbauen.py`: it counts them and updates `index.html`, which is allowed for this from any game's work. `--pruefen` must report nothing before the merge.
- Follow "Rules for a game" in `README.md` and the guides in `gemeinsam/`.
- Raise the `APP_VER` of the page you change.
- Ask Jo before merging to `main`.
