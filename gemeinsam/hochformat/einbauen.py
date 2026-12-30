#!/usr/bin/env python3
"""Puts the block "Portrait only" (hochformat.js) at the end of the head of the start page and of every game.

Run it after changing hochformat.js. Then raise the version of every page; the games with a build.sh have to be built again."""
from pathlib import Path
R = Path(__file__).resolve().parents[2]
new = (Path(__file__).resolve().parent / 'hochformat.js').read_text()
A, B = '<script>\n// ---- Portrait only (Jo', '// ---- End of portrait only ----\n</script>\n'

pages = [R / 'index.html']
for d in sorted(p for p in R.iterdir() if (p / f'{p.name}.html').exists()):
    f = d / 'src' / f'{d.name}.html'
    pages.append(f if f.exists() else d / f'{d.name}.html')
for f in pages:
    s = f.read_text()
    if A in s:
        i = s.index(A)  # it stays where it is
        s = s[:i] + new + s[s.index(B, i) + len(B):]
    elif f.parent.name != 'creator' and 'creator' not in f.parts:
        i = s.index('</head>')
        s = s[:i] + new + s[i:]
    f.write_text(s)
    print(f.relative_to(R))
