#!/usr/bin/env python3
"""Puts the success animation into every game, right below the pointer to the help: erfolg.js with the part of the game from spiele/<game>.js.

Run it after changing one of these files. Then raise the version of every game; those with a build.sh have to be built again.
A game without a file in spiele/ gets nothing (Meirei: its robot walking to the goal is the animation)."""
from pathlib import Path
R = Path(__file__).resolve().parents[2]
H = Path(__file__).resolve().parent
A, B = '// ---- Success animation (Jo', '// ---- End of the success animation ----\n'
AFTER = '// ---- End of the pointer to the help ----\n'
base = (H / 'erfolg.js').read_text()

for p in sorted((H / 'spiele').glob('*.js')):
    d = R / p.stem
    f = d / 'src' / f'{d.name}.html'
    if not f.exists():
        f = d / f'{d.name}.html'
    s = f.read_text()
    new = base.replace('/*__SPIEL__*/', p.read_text().rstrip())
    if A in s:
        i = s.index(A)
        s = s[:i] + new + s[s.index(B, i) + len(B):]
    else:
        i = s.index(AFTER) + len(AFTER)
        s = s[:i] + new + s[i:]
    f.write_text(s)
    print(f.relative_to(R))
