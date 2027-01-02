#!/usr/bin/env python3
"""Puts the pointer to the help (hinweis.css, hinweis.js) into every game, right below the help blocks of gemeinsam/hilfe/.

Run it after changing hinweis.css or hinweis.js. Then raise the version of every game; those with a build.sh have to be built again.
There is no setting for it any more (Jo, 2027-01-02)."""
from pathlib import Path
R = Path(__file__).resolve().parents[2]
H = Path(__file__).resolve().parent


def put(s, new, a, b, after):
    if a not in s:  # new game: below the help
        i = s.index(after) + len(after)
        return s[:i] + new + s[i:]
    i = s.index(a)
    j = s.index(b, i)
    return s[:i] + new + s[j + len(b):]


for d in sorted(p for p in R.iterdir() if (p / f'{p.name}.html').exists() and p.name != 'creator'):
    f = d / 'src' / f'{d.name}.html'
    if not f.exists():
        f = d / f'{d.name}.html'
    s = f.read_text()
    s = put(s, (H / 'hinweis.css').read_text(), '/* ---- Pointer to the help (Jo', '/* ---- End of the pointer to the help ---- */\n', '/* ---- End of the help ---- */\n')
    s = put(s, (H / 'hinweis.js').read_text(), '// ---- Pointer to the help (Jo', '// ---- End of the pointer to the help ----\n', '// ---- End of the help ----\n')
    f.write_text(s)
    print(f.relative_to(R))
