#!/usr/bin/env python3
"""Puts the layout of the game screen for a tablet in landscape into every game: quer.css and quer.js.

Run it after changing one of these files. Then raise the version of every game; those with a build.sh have to be built again.
What belongs to one game only stands in that game under "Only this game", in a query of the same size. The blocks go in by themselves."""
from pathlib import Path
R = Path(__file__).resolve().parents[2]
H = Path(__file__).resolve().parent
css, js = ((H / f'quer.{e}').read_text() for e in ('css', 'js'))
CA, CB = '/* ---- Tablet in landscape', '/* ---- End of the tablet in landscape ---- */\n'
JA, JB = '// ---- Tablet in landscape', '// ---- End of the tablet in landscape ----\n'
# Right after the shared game screen, so the rules of a game under "Only this game" win
ONLY = '/* Only this game */\n'
AFTER = '// ---- End of the pointer to the help ----\n'


def put(s, a, b, new, at):
    if a in s:
        i = s.index(a)
        return s[:i] + new + s[s.index(b, i) + len(b):]
    return s[:at(s)] + new + s[at(s):]


def only(s):
    return s.index(ONLY, s.index('/* ---- Game screen'))


for d in sorted(p.parent for p in R.glob('*/*.webmanifest')):
    f = d / 'src' / f'{d.name}.html'
    if not f.exists():
        f = d / f'{d.name}.html'
    if not f.exists():
        continue
    s = f.read_text()
    if '<div id="pz"' not in s:
        continue
    s = put(s, CA, CB, css, only)
    s = put(s, JA, JB, js, lambda s: s.index(AFTER) + len(AFTER))
    f.write_text(s)
    print(f.relative_to(R))
