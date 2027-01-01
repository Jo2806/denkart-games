#!/usr/bin/env python3
"""Puts the help window (hilfe.css, hilfe.js) into every game.

Run it after changing hilfe.css or hilfe.js. Then raise the version of every game; those with a build.sh have to be built again.
Texts and pictures of a game are in its own helpData(), right below the block; what helpData() returns is explained at the top of hilfe.js.
A new game needs the markers of both blocks, its helpData(), help() and the "?" buttons #hp (game screen) and #hp0 (start screen)."""
from pathlib import Path
R = Path(__file__).resolve().parents[2]
H = Path(__file__).resolve().parent


def put(s, new, a, b):
    i = s.index(a)
    j = s.index(b, i)
    return s[:i] + new + s[j + len(b):]


for d in sorted(p for p in R.iterdir() if (p / f'{p.name}.html').exists()):
    f = d / 'src' / f'{d.name}.html'
    if not f.exists():
        f = d / f'{d.name}.html'
    s = f.read_text()
    if '/* ---- Help (Jo' not in s:  # the Creator is no game
        continue
    s = put(s, (H / 'hilfe.css').read_text(), '/* ---- Help (Jo, 2026-12-26)', '/* ---- End of the help ---- */\n')
    s = put(s, (H / 'hilfe.js').read_text(), '// ---- Help (Jo, 2026-12-26)', '// ---- End of the help ----\n')
    f.write_text(s)
    print(f.relative_to(R))
