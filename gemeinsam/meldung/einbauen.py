#!/usr/bin/env python3
"""Puts the messages at the top (meldung.css, meldung.js) into every game.

Run it after changing meldung.css or meldung.js. Then raise the version of every game; those with a build.sh have to be built again.
A new game needs <div id="toast"></div> and the markers of both blocks."""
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
    s = put(s, (H / 'meldung.css').read_text(), '/* ---- Messages (Jo', '/* ---- End of the messages ---- */\n')
    s = put(s, (H / 'meldung.js').read_text(), '// ---- Messages (Jo', '// ---- End of the messages ----\n')
    f.write_text(s)
    print(f.relative_to(R))
