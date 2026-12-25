#!/usr/bin/env python3
"""Puts the names of the games (namen.js) into the start page and into every game, in front of the icons.

Run it after changing a name or adding a game. Then raise the version of every page; the games with a build.sh have to be built again."""
from pathlib import Path
R = Path(__file__).resolve().parents[2]
new = (Path(__file__).resolve().parent / 'namen.js').read_text()
A, B, C = '// ---- Names of the games', '// ---- End of the names ----\n', '// ---- Icons (the same block'

pages = [(R / 'index.html', '')]
for d in sorted(p for p in R.iterdir() if (p / f'{p.name}.html').exists()):
    f = d / 'src' / f'{d.name}.html'
    pages.append((f if f.exists() else d / f'{d.name}.html', d.name))
for f, cur in pages:
    assert not cur or f'{cur}:[' in new, f'{cur} has no names in namen.js'
    s = f.read_text()
    if A in s:
        i = s.index(A)
        s = s[:i] + s[s.index(B, i) + len(B):]
    i = s.index(C)
    f.write_text(s[:i] + new.replace('CUR_', cur) + s[i:])
    print(f.relative_to(R))
