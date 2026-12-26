#!/usr/bin/env python3
"""Puts the block "Themes" (farbwelt.js) at the end of the head of the start page and of every game, below the block of gemeinsam/hochformat/.

Run it after changing farbwelt.js. Then raise the version of every page; the games with a build.sh have to be built again."""
from pathlib import Path
R = Path(__file__).resolve().parents[2]
new = (Path(__file__).resolve().parent / 'farbwelt.js').read_text()
A, B = '<script>\n// ---- Themes (Jo', '// ---- End of the themes ----\n</script>\n'

pages = [R / 'index.html']
for d in sorted(p for p in R.iterdir() if (p / f'{p.name}.html').exists()):
    f = d / 'src' / f'{d.name}.html'
    pages.append(f if f.exists() else d / f'{d.name}.html')
for f in pages:
    s = f.read_text()
    if A in s:
        i = s.index(A)
        s = s[:i] + s[s.index(B, i) + len(B):]
    i = s.index('</head>')
    f.write_text(s[:i] + new + s[i:])
    print(f.relative_to(R))
