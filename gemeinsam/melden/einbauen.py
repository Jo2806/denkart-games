#!/usr/bin/env python3
"""Puts the window "Fehler oder Wunsch melden" (melden.css, melden.js) into the start page and every game.

Run it after changing melden.css or melden.js. Then raise the version of every page; games with a build.sh have to be built again.
It is opened from "Entdecken" on the start page (#mlb) and from the end of the help of every game (gemeinsam/hilfe/).
The address stands only in melden.js (TO). It is a placeholder and must be a real one before the app goes on sale.
melden.js must stand before every popstate listener of a page: on Android the back key closes only this window."""
from pathlib import Path
R = Path(__file__).resolve().parents[2]
H = Path(__file__).resolve().parent


def put(s, new, a, b, after):
    if a not in s:  # new page: below the line that starts with after
        i = s.index('\n', s.index(after)) + 1
        return s[:i] + new + s[i:]
    i = s.index(a)
    j = s.index(b, i)
    return s[:i] + new + s[j + len(b):]


def page(f, css, cur):
    s = f.read_text()
    s = put(s, (H / 'melden.css').read_text(), '/* ---- Report a bug or a wish (Jo', '/* ---- End of the report ---- */\n', css)
    s = put(s, (H / 'melden.js').read_text().replace('"CUR_"', f'"{cur}"'), '// ---- Report a bug or a wish (Jo', '// ---- End of the report ----\n', '// ---- End of the names ----')
    f.write_text(s)
    print(f.relative_to(R))


page(R / 'index.html', '.abv{', '')
for d in sorted(p for p in R.iterdir() if (p / f'{p.name}.html').exists() and p.name != 'creator'):
    f = d / 'src' / f'{d.name}.html'
    page(f if f.exists() else d / f'{d.name}.html', '/* ---- End of the help ---- */', d.name)
