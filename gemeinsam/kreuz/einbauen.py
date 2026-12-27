#!/usr/bin/env python3
"""Puts the look of the cross that closes a window (kreuz.css) into the start page and every game, below the report block.

Run it after changing kreuz.css. Then raise the version of every page; games with a build.sh have to be built again.
It works for every button with the class hx or mf-x and for the statistics (data-sx="x"). The windows of the start page
draw the same cross themselves (.wbx .ib in index.html)."""
from pathlib import Path
R = Path(__file__).resolve().parents[2]
A, B, C = '/* ---- Cross of the windows (Jo', '/* ---- End of the cross ---- */\n', '/* ---- End of the report ---- */\n'
new = (Path(__file__).resolve().parent / 'kreuz.css').read_text()

pages = [R / 'index.html']
for d in sorted(p for p in R.iterdir() if (p / f'{p.name}.html').exists()):
    f = d / 'src' / f'{d.name}.html'
    pages.append(f if f.exists() else d / f'{d.name}.html')
for f in pages:
    s = f.read_text()
    if A in s:
        i = s.index(A)
        s = s[:i] + s[s.index(B, i) + len(B):]
    i = s.index(C) + len(C)
    f.write_text(s[:i] + new + s[i:])
    print(f.relative_to(R))
