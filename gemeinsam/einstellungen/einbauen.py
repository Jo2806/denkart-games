#!/usr/bin/env python3
"""Puts the window "Einstellungen" (einstellungen.css, einstellungen.js) into every game. The start page gets only the script, for the small pictures of the themes.

Run it after changing one of the two files, then gemeinsam/texte/einbauen.py. Then raise the version of every page; games with a build.sh have to be built again.
What a game offers itself stands in its settings(): SET.open(box, SET.group(...) + ...), see any game."""
from pathlib import Path
R = Path(__file__).resolve().parents[2]
H = Path(__file__).resolve().parent
css, js = ((H / f'einstellungen.{e}').read_text() for e in ('css', 'js'))


def put(s, a, b, new, after):
    if a in s:
        i = s.index(a)
        s = s[:i] + s[s.index(b, i) + len(b):]
    i = s.index(after) + len(after)
    return s[:i] + new + s[i:]


pages = [(R / 'index.html', '')]
for d in sorted(p for p in R.iterdir() if (p / f'{p.name}.html').exists() and p.name != 'creator'):
    f = d / 'src' / f'{d.name}.html'
    pages.append((f if f.exists() else d / f'{d.name}.html', d.name))
for f, n in pages:
    s = f.read_text()
    if n:
        s = put(s, '/* ---- Settings of the game (Jo', '/* ---- End of the settings of the game ---- */\n', css, '/* ---- End of the cross ---- */\n')
    s = put(s, '// ---- Settings of a game (Jo', '// ---- End of the settings of a game ----\n', js.replace('/*__SPIEL__*/', n), '// ---- End of the report ----\n')
    f.write_text(s)
    print(f.relative_to(R))
