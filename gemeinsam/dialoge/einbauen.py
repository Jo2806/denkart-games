#!/usr/bin/env python3
"""Puts the dialogs "Spiel verlassen?", "Pause" and the result of a game into every game: dialoge.html (#pz), dialoge.css and dialoge.js.

Run it after changing one of these files. Then raise the version of every game; those with a build.sh have to be built again.
A new game needs: the line <div id="pz" ...>, the css of the pause in its last <style>, and in its script the end of a game with DLG.end() and DLG.open()
(see fin() and endOpen() of any game). The blocks go in by themselves."""
import re
from pathlib import Path
R = Path(__file__).resolve().parents[2]
H = Path(__file__).resolve().parent
html, css, js = ((H / f'dialoge.{e}').read_text() for e in ('html', 'css', 'js'))
CA, CB = '/* ---- Dialogs (Jo', '/* ---- End of the dialogs ---- */\n'
JA, JB = '// ---- Dialogs (Jo', '// ---- End of the dialogs ----\n'
AFTER = '// ---- End of the pointer to the help ----\n'


def put(s, a, b, new, at):
    if a in s:
        i = s.index(a)
        return s[:i] + new + s[s.index(b, i) + len(b):]
    return s[:at(s)] + new + s[at(s):]


for d in sorted(p.parent for p in R.glob('*/*.webmanifest')):
    f = d / 'src' / f'{d.name}.html'
    if not f.exists():
        f = d / f'{d.name}.html'
    if not f.exists():
        continue
    s = f.read_text()
    if '<div id="pz"' not in s:
        continue
    s = re.sub(r'<div id="pz" hidden>.*\n', lambda m: html, s, count=1)
    # The last <style> of the head: after the css of the game screen
    s = put(s, CA, CB, css, lambda s: s.rindex('</style>', 0, s.index('<div id="pz"')))
    s = put(s, JA, JB, js.replace('/*__SPIEL__*/', d.name), lambda s: s.index(AFTER) + len(AFTER))
    f.write_text(s)
    print(f.relative_to(R))
