#!/usr/bin/env python3
"""Puts the start screen (start.css, start.js) into every game. What belongs to one game only stands below it under "Only this game".

Run it after changing start.css or start.js. Then raise the version of every game; those with a build.sh have to be built again."""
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
    if '/* ---- Start screen (Jo' not in s:  # the Creator has a page of its own
        continue
    s = put(s, (H / 'start.css').read_text(), '/* ---- Start screen (Jo', '/* ---- End of the start screen ---- */\n')
    s = put(s, (H / 'start.js').read_text(), '// ---- Start screen (Jo', '// ---- End of the start screen ----\n')
    f.write_text(s)
    print(f.relative_to(R))
